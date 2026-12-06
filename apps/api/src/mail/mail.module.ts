import { Global, Module } from '@nestjs/common';
import nodemailer from 'nodemailer';
import { config } from '../config.js';
import { MAIL_TRANSPORT, MailService } from './mail.service.js';

@Global()
@Module({
  providers: [
    {
      provide: MAIL_TRANSPORT,
      useFactory: () =>
        config.smtp
          ? nodemailer.createTransport({
              host: config.smtp.host,
              port: config.smtp.port,
              secure: config.smtp.secure,
              auth: config.smtp.user
                ? { user: config.smtp.user, pass: config.smtp.password ?? '' }
                : undefined,
            })
          : null,
    },
    MailService,
  ],
  exports: [MailService],
})
export class MailModule {}
