import { createHash, randomBytes } from 'node:crypto';
import { GoneException, Injectable, Logger } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { SignInChallenge } from '@sage/shared';
import { DataSource, IsNull } from 'typeorm';
import { passwordResetMail, signInLinkMail } from '../mail/templates.js';
import { MailService } from '../mail/mail.service.js';
import { User } from '../users/user.entity.js';
import { EmailToken, EmailTokenPurpose } from './email-token.entity.js';
import { hashPassword } from './password.js';
import { Session } from './session.entity.js';
import {
  type SignedIn,
  TwoFactorService,
} from '../two-factor/two-factor.service.js';

const hash = (token: string) =>
  createHash('sha256').update(token).digest('hex');

const LIFETIME_MS: Record<EmailTokenPurpose, number> = {
  signIn: 15 * 60_000,
  passwordReset: 60 * 60_000,
};

const NOT_VALID =
  'This link has expired or has already been used. You can ask for a new one.';

/**
 * Magic-link sign-in and password reset. Requests never say whether an
 * account exists. Links put the token after `#`, so it never reaches a
 * server log, and the app posts it back to finish.
 */
@Injectable()
export class EmailAuthService {
  private readonly logger = new Logger('EmailAuth');

  constructor(
    @InjectDataSource() private readonly db: DataSource,
    private readonly mail: MailService,
    private readonly twoFactor: TwoFactorService,
  ) {}

  async request(email: string, purpose: EmailTokenPurpose): Promise<void> {
    if (!this.mail.enabled) return;
    const user = await this.db.getRepository(User).findOneBy({ email });
    if (!user?.email) return;
    const token = randomBytes(32).toString('base64url');
    await this.db.getRepository(EmailToken).insert({
      userId: user.id,
      purpose,
      tokenHash: hash(token),
      expiresAt: new Date(Date.now() + LIFETIME_MS[purpose]),
    });
    const mail =
      purpose === EmailTokenPurpose.SignIn
        ? signInLinkMail(user.email, this.mail.link(`/email-sign-in#${token}`))
        : passwordResetMail(
            user.email,
            this.mail.link(`/reset-password#${token}`),
          );
    try {
      await this.mail.send(mail);
    } catch (err) {
      // Logged, not shown: the reply must look the same either way.
      this.logger.error(
        `Couldn’t send ${purpose} email: ${(err as Error).message}`,
      );
    }
  }

  /** Marks the token used and returns its user id. */
  private async consume(
    token: string,
    purpose: EmailTokenPurpose,
  ): Promise<string> {
    const repo = this.db.getRepository(EmailToken);
    const row = await repo.findOneBy({
      tokenHash: hash(token),
      purpose,
      usedAt: IsNull(),
    });
    if (!row || row.expiresAt <= new Date()) throw new GoneException(NOT_VALID);
    // Only one request can flip usedAt, so a link can't be used twice.
    const { affected } = await repo.update(
      { id: row.id, usedAt: IsNull() },
      { usedAt: new Date() },
    );
    if (!affected) throw new GoneException(NOT_VALID);
    return row.userId;
  }

  /** The first sign-in step by email link; the caller asks for the second. */
  async signInWithLink(token: string): Promise<User> {
    const userId = await this.consume(token, EmailTokenPurpose.SignIn);
    return this.db.getRepository(User).findOneByOrFail({ id: userId });
  }

  /**
   * Sets the new password and signs out everywhere else. People with an
   * authenticator still need it to sign in here.
   */
  async resetPassword(
    token: string,
    password: string,
    deviceLabel: string | null,
  ): Promise<SignInChallenge | SignedIn> {
    const userId = await this.consume(token, EmailTokenPurpose.PasswordReset);
    await this.db
      .getRepository(User)
      .update(userId, { passwordHash: await hashPassword(password) });
    await this.db
      .getRepository(Session)
      .update({ userId, revokedAt: IsNull() }, { revokedAt: new Date() });
    const user = await this.db
      .getRepository(User)
      .findOneByOrFail({ id: userId });
    return this.twoFactor.afterPasswordReset(user, deviceLabel);
  }
}
