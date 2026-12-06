import {
  BadGatewayException,
  BadRequestException,
  Controller,
  Get,
  HttpCode,
  Post,
} from '@nestjs/common';
import { type AppConfig, Permission } from '@sage/shared';
import type { AuthUser } from '../auth/auth-user.js';
import { CurrentUser, Public, Requires } from '../auth/decorators.js';
import { MailService } from '../mail/mail.service.js';
import { testMail } from '../mail/templates.js';

@Controller()
export class ServerController {
  constructor(private readonly mail: MailService) {}

  /** What the app needs before sign-in, such as whether email links work. */
  @Public()
  @Get('config')
  config(): AppConfig {
    return { emailEnabled: this.mail.enabled };
  }

  /** Sends a test email to the admin asking for it. */
  @Post('server/email/test')
  @HttpCode(204)
  @Requires(Permission.ServerSettings)
  async testEmail(@CurrentUser() user: AuthUser): Promise<void> {
    if (!this.mail.enabled) {
      throw new BadRequestException(
        'Email isn’t set up. Add SMTP_HOST and PUBLIC_URL to the Docker env.',
      );
    }
    if (!user.email)
      throw new BadRequestException('Your account has no email address.');
    try {
      await this.mail.send(testMail(user.email));
    } catch (err) {
      throw new BadGatewayException(
        `The mail server said: ${(err as Error).message}`,
      );
    }
  }
}
