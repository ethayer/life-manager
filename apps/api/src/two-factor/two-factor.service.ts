import { createHash, randomBytes, randomInt } from 'node:crypto';
import {
  BadRequestException,
  ForbiddenException,
  GoneException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import {
  canResetTwoFactor,
  SecondFactor,
  type SignInChallenge,
  STEP_UP_REQUIRED,
  type TotpSetup,
  type TwoFactorStatus,
} from '@sage/shared';
import { DataSource, IsNull } from 'typeorm';
import type { AuthUser } from '../auth/auth-user.js';
import { verifyPassword } from '../auth/password.js';
import { Session } from '../auth/session.entity.js';
import { SessionsService } from '../auth/sessions.service.js';
import { MailService } from '../mail/mail.service.js';
import { signInCodeMail, twoFactorResetMail } from '../mail/templates.js';
import { User } from '../users/user.entity.js';
import {
  AuthChallenge,
  ChallengeKind,
  FirstFactor,
} from './auth-challenge.entity.js';
import { PasskeysService } from './passkeys.service.js';
import { RecoveryCode } from './recovery-code.entity.js';
import { open, seal } from './secret-box.js';
import { newTotpSecret, otpauthUri, verifyTotp } from './totp.js';

const CHALLENGE_MS = 10 * 60_000;
const EMAIL_CODE_MS = 10 * 60_000;
/** How long a passed second step keeps sensitive changes open. */
const STEP_UP_MS = 10 * 60_000;
const MAX_ATTEMPTS = 5;
const RECOVERY_CODES = 10;
/** No 0/O or 1/I/L, so codes are easy to copy by hand. */
const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');
const normalizeRecovery = (code: string) =>
  code.toLowerCase().replace(/[^a-z0-9]/g, '');
const emailCodeHash = (challengeId: string, code: string) =>
  sha256(`${challengeId}:${code.replace(/\s/g, '')}`);

const EXPIRED = 'This sign-in took too long. Please start again.';
const WRONG = 'That code didn’t work. Check it and try again.';

export function maskEmail(email: string) {
  const [name, domain] = email.split('@');
  return `${name.slice(0, 1)}••••@${domain}`;
}

/** Where a successful second step leads: a session token, and any new recovery codes. */
export interface SignedIn {
  sessionToken: string;
  recoveryCodes?: string[];
}

/**
 * Everyone signs in with two different things. The first step is a password
 * or an email link; the second is an authenticator code, an emailed code,
 * the password (after an email link), or a recovery code. People with no
 * second way yet set up an authenticator during sign-in.
 */
@Injectable()
export class TwoFactorService {
  private readonly logger = new Logger('TwoFactor');

  constructor(
    @InjectDataSource() private readonly db: DataSource,
    private readonly sessions: SessionsService,
    private readonly mail: MailService,
    private readonly passkeys: PasskeysService,
  ) {}

  private get users() {
    return this.db.getRepository(User);
  }
  private get challenges() {
    return this.db.getRepository(AuthChallenge);
  }
  private get recoveryCodes() {
    return this.db.getRepository(RecoveryCode);
  }

  emailAvailable(user: Pick<User, 'email'>) {
    return this.mail.enabled && !!user.email;
  }

  private recoveryLeft(userId: string) {
    return this.recoveryCodes.countBy({ userId, usedAt: IsNull() });
  }

  async signInMethods(user: User, first: FirstFactor): Promise<SecondFactor[]> {
    const methods: SecondFactor[] = [];
    if (await this.passkeys.count(user.id)) methods.push(SecondFactor.Passkey);
    if (user.totpSecret) methods.push(SecondFactor.Totp);
    if (first === FirstFactor.Password && this.emailAvailable(user)) {
      methods.push(SecondFactor.Email);
    }
    if (first === FirstFactor.Email && user.passwordHash) {
      methods.push(SecondFactor.Password);
    }
    if (!methods.length) methods.push(SecondFactor.TotpSetup);
    if (await this.recoveryLeft(user.id)) methods.push(SecondFactor.Recovery);
    return methods;
  }

  /** After the first step: a challenge for the second. */
  async challenge(user: User, first: FirstFactor): Promise<SignInChallenge> {
    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + CHALLENGE_MS);
    await this.challenges.insert({
      userId: user.id,
      kind: ChallengeKind.SignIn,
      tokenHash: sha256(token),
      firstFactor: first,
      expiresAt,
    });
    const methods = await this.signInMethods(user, first);
    return {
      status: 'challenge',
      token,
      methods,
      emailHint:
        methods.includes(SecondFactor.Email) && user.email
          ? maskEmail(user.email)
          : null,
      expiresAt: expiresAt.toISOString(),
    };
  }

  /**
   * After a password reset by email: the email was one step and the new
   * password can't be the other, so people with an authenticator still
   * need it. Everyone else is signed in.
   */
  async afterPasswordReset(
    user: User,
    deviceLabel: string | null,
  ): Promise<SignInChallenge | SignedIn> {
    if (
      user.totpSecret ||
      (await this.recoveryLeft(user.id)) ||
      (await this.passkeys.count(user.id))
    ) {
      const c = await this.challenge(user, FirstFactor.Email);
      c.methods = c.methods.filter(
        (m) =>
          m === SecondFactor.Passkey ||
          m === SecondFactor.Totp ||
          m === SecondFactor.Recovery,
      );
      if (c.methods.length) return c;
    }
    return {
      sessionToken: await this.sessions.create(
        user.id,
        deviceLabel,
        undefined,
        true,
      ),
    };
  }

  private async openChallenge(token: string) {
    const row = await this.challenges.findOneBy({
      tokenHash: sha256(token),
      kind: ChallengeKind.SignIn,
      usedAt: IsNull(),
    });
    if (!row || row.expiresAt <= new Date() || row.attempts >= MAX_ATTEMPTS) {
      throw new GoneException(EXPIRED);
    }
    const user = row.userId
      ? await this.users.findOneBy({ id: row.userId })
      : null;
    if (!user) throw new GoneException(EXPIRED);
    return { row, user };
  }

  private async wrongCode(row: AuthChallenge): Promise<never> {
    await this.challenges.increment({ id: row.id }, 'attempts', 1);
    throw new UnauthorizedException(
      row.attempts + 1 >= MAX_ATTEMPTS ? EXPIRED : WRONG,
    );
  }

  private async sendEmailCode(row: AuthChallenge, user: User) {
    if (!this.emailAvailable(user)) {
      throw new BadRequestException('Email codes aren’t available.');
    }
    const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
    await this.challenges.update(row.id, {
      emailCodeHash: emailCodeHash(row.id, code),
      emailCodeExpiresAt: new Date(Date.now() + EMAIL_CODE_MS),
    });
    try {
      await this.mail.send(signInCodeMail(user.email!, code));
    } catch (err) {
      this.logger.error(`Couldn’t send a code: ${(err as Error).message}`);
      throw new BadRequestException(
        'Sage couldn’t send the email. Try another way, or ask your admin.',
      );
    }
  }

  async emailSignInCode(token: string) {
    const { row, user } = await this.openChallenge(token);
    if (row.firstFactor !== FirstFactor.Password) {
      throw new BadRequestException('Email codes aren’t available here.');
    }
    await this.sendEmailCode(row, user);
  }

  async totpSetupForSignIn(token: string): Promise<TotpSetup> {
    const { row, user } = await this.openChallenge(token);
    const methods = await this.signInMethods(user, row.firstFactor!);
    if (!methods.includes(SecondFactor.TotpSetup)) {
      throw new BadRequestException('You already have a second step.');
    }
    return this.newPendingTotp(user);
  }

  /** Checks one second-step answer for a user; true if it's right. */
  private async check(
    user: User,
    method: SecondFactor,
    code: string,
    challenge?: AuthChallenge,
  ): Promise<boolean> {
    switch (method) {
      case SecondFactor.Totp: {
        if (!user.totpSecret) return false;
        const step = verifyTotp(open(user.totpSecret), code, user.totpLastStep);
        if (step === null) return false;
        // Only one request can move the step forward.
        const { affected } = await this.users
          .createQueryBuilder()
          .update()
          .set({ totpLastStep: step })
          .where('id = :id', { id: user.id })
          .andWhere('(totp_last_step IS NULL OR totp_last_step < :step)', {
            step,
          })
          .execute();
        return !!affected;
      }
      case SecondFactor.Email: {
        if (!challenge?.emailCodeHash || !challenge.emailCodeExpiresAt) {
          return false;
        }
        if (challenge.emailCodeExpiresAt <= new Date()) return false;
        return challenge.emailCodeHash === emailCodeHash(challenge.id, code);
      }
      case SecondFactor.Recovery: {
        const { affected } = await this.recoveryCodes.update(
          {
            userId: user.id,
            codeHash: sha256(normalizeRecovery(code)),
            usedAt: IsNull(),
          },
          { usedAt: new Date() },
        );
        return !!affected;
      }
      case SecondFactor.Password:
        return verifyPassword(code, user.passwordHash);
      case SecondFactor.Passkey:
        // Passkeys answer through their own endpoints, not a typed code.
        return false;
      case SecondFactor.TotpSetup: {
        if (!user.totpPendingSecret) return false;
        const secret = open(user.totpPendingSecret);
        const step = verifyTotp(secret, code, null);
        if (step === null) return false;
        await this.users.update(user.id, {
          totpSecret: user.totpPendingSecret,
          totpPendingSecret: null,
          totpLastStep: step,
          totpEnabledAt: new Date(),
        });
        return true;
      }
    }
  }

  /** The second sign-in step. */
  async verifySignIn(
    token: string,
    method: SecondFactor,
    code: string,
    deviceLabel: string | null,
  ): Promise<SignedIn> {
    const { row, user } = await this.openChallenge(token);
    const allowed = await this.signInMethods(user, row.firstFactor!);
    if (!allowed.includes(method)) {
      throw new BadRequestException('That way isn’t available here.');
    }
    if (!(await this.check(user, method, code, row))) {
      return this.wrongCode(row);
    }
    return this.passed(row, user, method, deviceLabel);
  }

  private async passed(
    row: AuthChallenge,
    user: User,
    method: SecondFactor,
    deviceLabel: string | null,
  ): Promise<SignedIn> {
    const { affected } = await this.challenges.update(
      { id: row.id, usedAt: IsNull() },
      { usedAt: new Date() },
    );
    if (!affected) throw new GoneException(EXPIRED);
    const recoveryCodes =
      method === SecondFactor.TotpSetup
        ? await this.newRecoveryCodes(user.id)
        : undefined;
    return {
      sessionToken: await this.sessions.create(
        user.id,
        deviceLabel,
        undefined,
        true,
      ),
      recoveryCodes,
    };
  }

  /** Second step by passkey: options for the browser, kept on the challenge. */
  async passkeySignInOptions(token: string) {
    const { row, user } = await this.openChallenge(token);
    const allowed = await this.signInMethods(user, row.firstFactor!);
    if (!allowed.includes(SecondFactor.Passkey)) {
      throw new BadRequestException('That way isn’t available here.');
    }
    const options = await this.passkeys.assertionOptions(user.id);
    await this.challenges.update(row.id, {
      webauthnChallenge: options.challenge,
    });
    return options as unknown as Record<string, unknown>;
  }

  async verifySignInPasskey(
    token: string,
    credential: unknown,
    deviceLabel: string | null,
  ): Promise<SignedIn> {
    const { row, user } = await this.openChallenge(token);
    if (!row.webauthnChallenge) throw new GoneException(EXPIRED);
    const ok = await this.passkeys.verify(
      credential,
      row.webauthnChallenge,
      user.id,
      false,
    );
    if (!ok) return this.wrongCode(row);
    return this.passed(row, user, SecondFactor.Passkey, deviceLabel);
  }

  // ── Signed in: confirming it's you, and managing your own second steps ──

  async stepUpMethods(user: User): Promise<SecondFactor[]> {
    const methods: SecondFactor[] = [];
    if (await this.passkeys.count(user.id)) methods.push(SecondFactor.Passkey);
    if (user.totpSecret) methods.push(SecondFactor.Totp);
    if (this.emailAvailable(user)) methods.push(SecondFactor.Email);
    if (await this.recoveryLeft(user.id)) methods.push(SecondFactor.Recovery);
    // Nothing else yet (email is off and no authenticator): the password.
    if (!methods.length && user.passwordHash) {
      methods.push(SecondFactor.Password);
    }
    return methods;
  }

  private async stepUpFresh(sessionId: string) {
    const session = await this.db
      .getRepository(Session)
      .findOneBy({ id: sessionId });
    return (
      !!session?.stepUpAt &&
      Date.now() - session.stepUpAt.getTime() < STEP_UP_MS
    );
  }

  /** Sensitive changes call this first. */
  async requireStepUp(sessionId: string) {
    if (!(await this.stepUpFresh(sessionId))) {
      throw new ForbiddenException({
        statusCode: 403,
        code: STEP_UP_REQUIRED,
        message: 'Please confirm it’s you first.',
      });
    }
  }

  private async me(auth: AuthUser) {
    const user = await this.users.findOneBy({ id: auth.id });
    if (!user) throw new UnauthorizedException('Please sign in.');
    return user;
  }

  async status(auth: AuthUser): Promise<TwoFactorStatus> {
    const user = await this.me(auth);
    return {
      totpEnabled: !!user.totpSecret,
      emailAvailable: this.emailAvailable(user),
      recoveryCodesLeft: await this.recoveryLeft(user.id),
      passkeys: await this.passkeys.count(user.id),
      stepUpMethods: await this.stepUpMethods(user),
      stepUpFresh: await this.stepUpFresh(auth.sessionId),
    };
  }

  private async stepUpChallenge(auth: AuthUser) {
    const now = new Date();
    const existing = await this.challenges.findOne({
      where: {
        sessionId: auth.sessionId,
        kind: ChallengeKind.StepUp,
        usedAt: IsNull(),
      },
      order: { createdAt: 'DESC' },
    });
    if (
      existing &&
      existing.expiresAt > now &&
      existing.attempts < MAX_ATTEMPTS
    ) {
      return existing;
    }
    const created = this.challenges.create({
      userId: auth.id,
      kind: ChallengeKind.StepUp,
      sessionId: auth.sessionId,
      expiresAt: new Date(now.getTime() + CHALLENGE_MS),
    });
    return this.challenges.save(created);
  }

  async emailStepUpCode(auth: AuthUser) {
    const user = await this.me(auth);
    await this.sendEmailCode(await this.stepUpChallenge(auth), user);
  }

  async stepUpPasskeyOptions(auth: AuthUser) {
    const challenge = await this.stepUpChallenge(auth);
    const options = await this.passkeys.assertionOptions(auth.id);
    await this.challenges.update(challenge.id, {
      webauthnChallenge: options.challenge,
    });
    return options as unknown as Record<string, unknown>;
  }

  async stepUpPasskey(auth: AuthUser, credential: unknown) {
    const challenge = await this.stepUpChallenge(auth);
    const ok =
      !!challenge.webauthnChallenge &&
      (await this.passkeys.verify(
        credential,
        challenge.webauthnChallenge,
        auth.id,
        false,
      ));
    if (!ok) {
      await this.wrongCode(challenge);
    }
    await this.challenges.update(challenge.id, { usedAt: new Date() });
    await this.db
      .getRepository(Session)
      .update(auth.sessionId, { stepUpAt: new Date() });
  }

  async stepUp(auth: AuthUser, method: SecondFactor, code: string) {
    const user = await this.me(auth);
    if (!(await this.stepUpMethods(user)).includes(method)) {
      throw new BadRequestException('That way isn’t available here.');
    }
    const challenge =
      method === SecondFactor.Email
        ? await this.stepUpChallenge(auth)
        : undefined;
    if (!(await this.check(user, method, code, challenge))) {
      if (challenge) await this.wrongCode(challenge);
      throw new UnauthorizedException(WRONG);
    }
    if (challenge) {
      await this.challenges.update(challenge.id, { usedAt: new Date() });
    }
    await this.db
      .getRepository(Session)
      .update(auth.sessionId, { stepUpAt: new Date() });
  }

  private async newPendingTotp(user: User): Promise<TotpSetup> {
    const secret = newTotpSecret();
    await this.users.update(user.id, { totpPendingSecret: seal(secret) });
    return {
      secret,
      uri: otpauthUri(secret, user.email ?? user.displayName),
    };
  }

  async startTotp(auth: AuthUser): Promise<TotpSetup> {
    await this.requireStepUp(auth.sessionId);
    return this.newPendingTotp(await this.me(auth));
  }

  async confirmTotp(auth: AuthUser, code: string): Promise<string[]> {
    const user = await this.me(auth);
    if (!(await this.check(user, SecondFactor.TotpSetup, code))) {
      throw new BadRequestException(WRONG);
    }
    return this.newRecoveryCodes(user.id);
  }

  async disableTotp(auth: AuthUser) {
    await this.requireStepUp(auth.sessionId);
    const user = await this.me(auth);
    if (!this.emailAvailable(user) && !(await this.passkeys.count(user.id))) {
      throw new BadRequestException(
        'Your authenticator is your only second step, so it has to stay. Everyone needs one.',
      );
    }
    await this.clearTotp(user.id);
  }

  async regenerateRecoveryCodes(auth: AuthUser): Promise<string[]> {
    await this.requireStepUp(auth.sessionId);
    return this.newRecoveryCodes(auth.id);
  }

  /** A manager or admin resets someone's two-factor, for a lost phone. */
  async resetFor(actor: AuthUser, targetId: string) {
    await this.requireStepUp(actor.sessionId);
    const target = await this.users.findOneBy({ id: targetId });
    if (!target) throw new NotFoundException('That person isn’t here.');
    if (!canResetTwoFactor(actor, target)) {
      throw new ForbiddenException('That isn’t available to your role.');
    }
    await this.clearTotp(target.id);
    await this.passkeys.removeAll(target.id);
    if (target.email && this.mail.enabled) {
      this.mail
        .send(twoFactorResetMail(target.email, actor.displayName))
        .catch((err: Error) =>
          this.logger.error(`Couldn’t send reset notice: ${err.message}`),
        );
    }
  }

  private async clearTotp(userId: string) {
    await this.users.update(userId, {
      totpSecret: null,
      totpPendingSecret: null,
      totpLastStep: null,
      totpEnabledAt: null,
    });
    await this.recoveryCodes.delete({ userId });
  }

  private async newRecoveryCodes(userId: string): Promise<string[]> {
    const codes = Array.from({ length: RECOVERY_CODES }, () => {
      const chars = Array.from(
        { length: 10 },
        () => ALPHABET[randomInt(ALPHABET.length)],
      ).join('');
      return `${chars.slice(0, 5)}-${chars.slice(5)}`;
    });
    await this.db.transaction(async (m) => {
      await m.getRepository(RecoveryCode).delete({ userId });
      await m.getRepository(RecoveryCode).insert(
        codes.map((c) => ({
          userId,
          codeHash: sha256(normalizeRecovery(c)),
          usedAt: null,
        })),
      );
    });
    return codes;
  }
}
