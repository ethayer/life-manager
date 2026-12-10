import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import {
  type AddPasskey,
  addPasskeySchema,
  type PasskeyOptions,
  type PasskeyView,
  type RenamePasskey,
  renamePasskeySchema,
  type StepUpPasskey,
  stepUpPasskeySchema,
  type WebauthnOptions,
  codeSchema,
  type CodeInput,
  type RecoveryCodes,
  stepUpRequestSchema,
  type StepUpRequest,
  type TotpSetup,
  type TwoFactorStatus,
} from '@sage/shared';
import type { Request } from 'express';
import type { AuthUser } from '../auth/auth-user.js';
import { deviceLabel } from '../auth/cookies.js';
import { CurrentUser, WhileViewing } from '../auth/decorators.js';
import { PasskeysService } from './passkeys.service.js';
import { TwoFactorService } from './two-factor.service.js';

/** Your own second steps, and confirming it's you before sensitive changes. */
/** Not while viewing as someone: their second steps are theirs alone. */
@Controller()
@WhileViewing('deny')
export class TwoFactorController {
  constructor(
    private readonly twoFactor: TwoFactorService,
    private readonly passkeys: PasskeysService,
  ) {}

  @Get('auth/two-factor')
  status(@CurrentUser() user: AuthUser): Promise<TwoFactorStatus> {
    return this.twoFactor.status(user);
  }

  @Post('auth/step-up/email-code')
  @HttpCode(204)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  emailStepUpCode(@CurrentUser() user: AuthUser): Promise<void> {
    return this.twoFactor.emailStepUpCode(user);
  }

  @Post('auth/step-up')
  @HttpCode(204)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  stepUp(
    @CurrentUser() user: AuthUser,
    @Body({ schema: stepUpRequestSchema }) body: StepUpRequest,
  ): Promise<void> {
    return this.twoFactor.stepUp(user, body.method, body.code);
  }

  @Post('auth/step-up/passkey-options')
  async stepUpPasskeyOptions(
    @CurrentUser() user: AuthUser,
  ): Promise<WebauthnOptions> {
    return { options: await this.twoFactor.stepUpPasskeyOptions(user) };
  }

  @Post('auth/step-up/passkey')
  @HttpCode(204)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  stepUpPasskey(
    @CurrentUser() user: AuthUser,
    @Body({ schema: stepUpPasskeySchema }) body: StepUpPasskey,
  ): Promise<void> {
    return this.twoFactor.stepUpPasskey(user, body.credential);
  }

  @Get('auth/passkeys')
  listPasskeys(@CurrentUser() user: AuthUser): Promise<PasskeyView[]> {
    return this.passkeys.list(user.id);
  }

  @Post('auth/passkeys/options')
  async passkeyOptions(@CurrentUser() user: AuthUser): Promise<PasskeyOptions> {
    await this.twoFactor.requireStepUp(user.sessionId);
    return this.passkeys.registrationOptions(user);
  }

  @Post('auth/passkeys')
  addPasskey(
    @CurrentUser() user: AuthUser,
    @Body({ schema: addPasskeySchema }) body: AddPasskey,
    @Req() req: Request,
  ): Promise<PasskeyView> {
    return this.passkeys.register(
      user,
      body.token,
      body.credential,
      body.label || deviceLabel(req),
    );
  }

  @Patch('auth/passkeys/:id')
  @HttpCode(204)
  renamePasskey(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: renamePasskeySchema }) body: RenamePasskey,
  ): Promise<void> {
    return this.passkeys.rename(user.id, id, body.label);
  }

  @Delete('auth/passkeys/:id')
  @HttpCode(204)
  async removePasskey(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.twoFactor.requireStepUp(user.sessionId);
    await this.passkeys.remove(user.id, id);
  }

  @Post('auth/two-factor/totp')
  startTotp(@CurrentUser() user: AuthUser): Promise<TotpSetup> {
    return this.twoFactor.startTotp(user);
  }

  @Post('auth/two-factor/totp/confirm')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async confirmTotp(
    @CurrentUser() user: AuthUser,
    @Body({ schema: codeSchema }) body: CodeInput,
  ): Promise<RecoveryCodes> {
    return { codes: await this.twoFactor.confirmTotp(user, body.code) };
  }

  @Delete('auth/two-factor/totp')
  @HttpCode(204)
  disableTotp(@CurrentUser() user: AuthUser): Promise<void> {
    return this.twoFactor.disableTotp(user);
  }

  @Post('auth/two-factor/recovery-codes')
  async regenerate(@CurrentUser() user: AuthUser): Promise<RecoveryCodes> {
    return { codes: await this.twoFactor.regenerateRecoveryCodes(user) };
  }

  /** For a lost phone. Needs a fresh confirmation from the person resetting. */
  @Post('household/members/:id/reset-two-factor')
  @HttpCode(204)
  reset(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.twoFactor.resetFor(user, id);
  }
}
