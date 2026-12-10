import { Global, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuthController } from './auth.controller.js';
import { AuthGuard } from './auth.guard.js';
import { EmailAuthService } from './email-auth.service.js';
import { SessionsService } from './sessions.service.js';
import { ViewAsController } from './view-as.controller.js';
import { TwoFactorController } from '../two-factor/two-factor.controller.js';
import { PasskeysService } from '../two-factor/passkeys.service.js';
import { TwoFactorService } from '../two-factor/two-factor.service.js';

@Global()
@Module({
  controllers: [AuthController, TwoFactorController, ViewAsController],
  providers: [
    SessionsService,
    EmailAuthService,
    TwoFactorService,
    PasskeysService,
    { provide: APP_GUARD, useClass: AuthGuard },
  ],
  exports: [SessionsService, TwoFactorService],
})
export class AuthModule {}
