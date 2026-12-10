import {
  Body,
  Controller,
  Get,
  HttpCode,
  Patch,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { InjectDataSource } from '@nestjs/typeorm';
import {
  type ChallengeToken,
  challengeTokenSchema,
  type ChallengeVerify,
  challengeVerifySchema,
  emailLinkSignInSchema,
  type PasskeyAnswer,
  passkeyAnswerSchema,
  type PasskeyOptions,
  type PreferencesUpdate,
  preferencesUpdateSchema,
  type WebauthnOptions,
  type EmailLinkSignIn,
  emailRequestSchema,
  type EmailRequest,
  resetPasswordSchema,
  type ResetPassword,
  type SessionUser,
  type SignInChallenge,
  signInRequestSchema,
  type SignInResult,
  type TotpSetup,
  type SignInRequest,
} from '@sage/shared';
import type { Request, Response } from 'express';
import { DataSource } from 'typeorm';
import { User } from '../users/user.entity.js';
import { type AuthUser, publicSessionUser } from './auth-user.js';
import {
  clearSessionCookie,
  deviceLabel,
  setSessionCookie,
} from './cookies.js';
import { CurrentUser, Public, WhileViewing } from './decorators.js';
import { EmailAuthService } from './email-auth.service.js';
import { EmailTokenPurpose } from './email-token.entity.js';
import { verifyPassword } from './password.js';
import { SessionsService } from './sessions.service.js';
import { FirstFactor } from '../two-factor/auth-challenge.entity.js';
import { PasskeysService } from '../two-factor/passkeys.service.js';
import {
  type SignedIn,
  TwoFactorService,
} from '../two-factor/two-factor.service.js';

@Controller('auth')
export class AuthController {
  constructor(
    @InjectDataSource() private readonly db: DataSource,
    private readonly sessions: SessionsService,
    private readonly emailAuth: EmailAuthService,
    private readonly twoFactor: TwoFactorService,
    private readonly passkeys: PasskeysService,
  ) {}

  /** Sets the cookie once both steps are done, or passes on the challenge. */
  private async result(
    req: Request,
    res: Response,
    outcome: SignInChallenge | SignedIn,
  ): Promise<SignInResult> {
    if ('status' in outcome) return outcome;
    setSessionCookie(req, res, outcome.sessionToken);
    const user = await this.sessions.resolve(outcome.sessionToken);
    return {
      status: 'signedIn',
      user: publicSessionUser(user!),
      ...(outcome.recoveryCodes && { recoveryCodes: outcome.recoveryCodes }),
    };
  }

  @Public()
  @Post('sign-in')
  @HttpCode(200)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async signIn(
    @Body({ schema: signInRequestSchema }) body: SignInRequest,
  ): Promise<SignInResult> {
    const user = await this.db
      .getRepository(User)
      .findOneBy({ email: body.email });
    const ok = await verifyPassword(body.password, user?.passwordHash ?? null);
    if (!user || !ok) {
      throw new UnauthorizedException('That email and password don’t match.');
    }
    return this.twoFactor.challenge(user, FirstFactor.Password);
  }

  /** Emails a one-time sign-in link, if the account exists. */
  @Public()
  @Post('email-link')
  @HttpCode(204)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async emailLink(
    @Body({ schema: emailRequestSchema }) body: EmailRequest,
  ): Promise<void> {
    await this.emailAuth.request(body.email, EmailTokenPurpose.SignIn);
  }

  @Public()
  @Post('email-link/verify')
  @HttpCode(200)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async verifyEmailLink(
    @Body({ schema: emailLinkSignInSchema }) body: EmailLinkSignIn,
  ): Promise<SignInResult> {
    const user = await this.emailAuth.signInWithLink(body.token);
    return this.twoFactor.challenge(user, FirstFactor.Email);
  }

  /** Second step: send a code by email. */
  @Public()
  @Post('challenge/email-code')
  @HttpCode(204)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  async challengeEmailCode(
    @Body({ schema: challengeTokenSchema }) body: ChallengeToken,
  ): Promise<void> {
    await this.twoFactor.emailSignInCode(body.token);
  }

  /** Second step for someone with none yet: a new authenticator key. */
  @Public()
  @Post('challenge/totp-setup')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  challengeTotpSetup(
    @Body({ schema: challengeTokenSchema }) body: ChallengeToken,
  ): Promise<TotpSetup> {
    return this.twoFactor.totpSetupForSignIn(body.token);
  }

  /** Second step by passkey. */
  @Public()
  @Post('challenge/passkey-options')
  @HttpCode(200)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async challengePasskeyOptions(
    @Body({ schema: challengeTokenSchema }) body: ChallengeToken,
  ): Promise<WebauthnOptions> {
    return { options: await this.twoFactor.passkeySignInOptions(body.token) };
  }

  @Public()
  @Post('challenge/passkey')
  @HttpCode(200)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async challengePasskey(
    @Body({ schema: passkeyAnswerSchema }) body: PasskeyAnswer,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<SignInResult> {
    return this.result(
      req,
      res,
      await this.twoFactor.verifySignInPasskey(
        body.token,
        body.credential,
        deviceLabel(req),
      ),
    );
  }

  /** Passkey alone: counts as both steps. */
  @Public()
  @Post('passkey/options')
  @HttpCode(200)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  passkeySignInOptions(): Promise<PasskeyOptions> {
    return this.passkeys.signInOptions();
  }

  @Public()
  @Post('passkey/verify')
  @HttpCode(200)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async passkeySignIn(
    @Body({ schema: passkeyAnswerSchema }) body: PasskeyAnswer,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<SignInResult> {
    return this.result(req, res, {
      sessionToken: await this.passkeys.signIn(
        body.token,
        body.credential,
        deviceLabel(req),
      ),
    });
  }

  @Public()
  @Post('challenge/verify')
  @HttpCode(200)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async challengeVerify(
    @Body({ schema: challengeVerifySchema }) body: ChallengeVerify,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<SignInResult> {
    return this.result(
      req,
      res,
      await this.twoFactor.verifySignIn(
        body.token,
        body.method,
        body.code,
        deviceLabel(req),
      ),
    );
  }

  /** Emails a password reset link, if the account exists. */
  @Public()
  @Post('password-reset')
  @HttpCode(204)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async requestPasswordReset(
    @Body({ schema: emailRequestSchema }) body: EmailRequest,
  ): Promise<void> {
    await this.emailAuth.request(body.email, EmailTokenPurpose.PasswordReset);
  }

  @Public()
  @Post('password-reset/confirm')
  @HttpCode(200)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async confirmPasswordReset(
    @Body({ schema: resetPasswordSchema }) body: ResetPassword,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<SignInResult> {
    return this.result(
      req,
      res,
      await this.emailAuth.resetPassword(
        body.token,
        body.password,
        deviceLabel(req),
      ),
    );
  }

  @Post('sign-out')
  @WhileViewing('allow')
  @HttpCode(204)
  async signOut(
    @CurrentUser() user: AuthUser,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    if (user.viewedBy) {
      await this.sessions.stopViewing(
        user.sessionId,
        user.viewedBy.id,
        user.id,
        'signed out',
      );
    }
    await this.sessions.revoke(user.sessionId);
    clearSessionCookie(req, res);
  }

  @Get('me')
  me(@CurrentUser() user: AuthUser): SessionUser {
    return publicSessionUser(user);
  }

  /** Saves personal choices, such as how checkboxes look, so every device shows them. */
  @Patch('me')
  async updateMe(
    @CurrentUser() user: AuthUser,
    @Body({ schema: preferencesUpdateSchema }) body: PreferencesUpdate,
  ): Promise<SessionUser> {
    if (Object.keys(body).length > 0) {
      await this.db.getRepository(User).update(user.id, body);
    }
    return publicSessionUser({ ...user, ...body });
  }
}
