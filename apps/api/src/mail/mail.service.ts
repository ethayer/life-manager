import { Inject, Injectable, Logger } from '@nestjs/common';
import type { Transporter } from 'nodemailer';
import { config } from '../config.js';

export const MAIL_TRANSPORT = Symbol('MAIL_TRANSPORT');

export interface Mail {
  to: string;
  subject: string;
  text: string;
  html: string;
}

/**
 * Sends email through the one SMTP server set in the Docker env.
 * Off (and every email feature hidden) until SMTP_HOST and PUBLIC_URL are set.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger('Mail');

  constructor(
    @Inject(MAIL_TRANSPORT) private readonly transport: Transporter | null,
  ) {}

  get enabled(): boolean {
    return this.transport !== null && config.publicUrl !== null;
  }

  /** An absolute link into the app, for emails. */
  link(path: string): string {
    return `${config.publicUrl}${path}`;
  }

  async send(mail: Mail): Promise<void> {
    if (!this.enabled || !this.transport) {
      throw new Error('Email isn’t set up on this server.');
    }
    await this.transport.sendMail({ from: config.smtp?.from, ...mail });
    this.logger.log(`Sent “${mail.subject}”`);
  }
}
