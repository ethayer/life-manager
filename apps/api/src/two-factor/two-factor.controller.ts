import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import {
  codeSchema,
  type CodeInput,
  type RecoveryCodes,
  stepUpRequestSchema,
  type StepUpRequest,
  type TotpSetup,
  type TwoFactorStatus,
} from '@sage/shared';
import type { AuthUser } from '../auth/auth-user.js';
import { CurrentUser } from '../auth/decorators.js';
import { TwoFactorService } from './two-factor.service.js';

/** Your own second steps, and confirming it's you before sensitive changes. */
@Controller()
export class TwoFactorController {
  constructor(private readonly twoFactor: TwoFactorService) {}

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
