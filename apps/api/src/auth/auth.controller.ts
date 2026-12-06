import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { InjectDataSource } from '@nestjs/typeorm';
import {
  emailLinkSignInSchema,
  type EmailLinkSignIn,
  emailRequestSchema,
  type EmailRequest,
  resetPasswordSchema,
  type ResetPassword,
  type SessionUser,
  signInRequestSchema,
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
import { CurrentUser, Public } from './decorators.js';
import { EmailAuthService } from './email-auth.service.js';
import { EmailTokenPurpose } from './email-token.entity.js';
import { verifyPassword } from './password.js';
import { SessionsService } from './sessions.service.js';

@Controller('auth')
export class AuthController {
  constructor(
    @InjectDataSource() private readonly db: DataSource,
    private readonly sessions: SessionsService,
    private readonly emailAuth: EmailAuthService,
  ) {}

  private async signedIn(req: Request, res: Response, token: string) {
    setSessionCookie(req, res, token);
    return publicSessionUser((await this.sessions.resolve(token))!);
  }

  @Public()
  @Post('sign-in')
  @HttpCode(200)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async signIn(
    @Body({ schema: signInRequestSchema }) body: SignInRequest,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<SessionUser> {
    const user = await this.db
      .getRepository(User)
      .findOneBy({ email: body.email });
    const ok = await verifyPassword(body.password, user?.passwordHash ?? null);
    if (!user || !ok) {
      throw new UnauthorizedException('That email and password don’t match.');
    }
    return this.signedIn(
      req,
      res,
      await this.sessions.create(user.id, deviceLabel(req)),
    );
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
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<SessionUser> {
    return this.signedIn(
      req,
      res,
      await this.emailAuth.signInWithLink(body.token, deviceLabel(req)),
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
  ): Promise<SessionUser> {
    return this.signedIn(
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
  @HttpCode(204)
  async signOut(
    @CurrentUser() user: AuthUser,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    await this.sessions.revoke(user.sessionId);
    clearSessionCookie(req, res);
  }

  @Get('me')
  me(@CurrentUser() user: AuthUser): SessionUser {
    return publicSessionUser(user);
  }
}
