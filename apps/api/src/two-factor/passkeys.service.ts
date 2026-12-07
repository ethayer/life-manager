import { createHash, randomBytes } from 'node:crypto';
import {
  BadRequestException,
  GoneException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { PasskeyOptions, PasskeyView } from '@sage/shared';
import {
  type AuthenticationResponseJSON,
  generateAuthenticationOptions,
  generateRegistrationOptions,
  type RegistrationResponseJSON,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from '@simplewebauthn/server';
import { DataSource, IsNull } from 'typeorm';
import type { AuthUser } from '../auth/auth-user.js';
import { SessionsService } from '../auth/sessions.service.js';
import { config } from '../config.js';
import { Passkey } from '../users/passkey.entity.js';
import { User } from '../users/user.entity.js';
import { AuthChallenge, ChallengeKind } from './auth-challenge.entity.js';

const CHALLENGE_MS = 5 * 60_000;
const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');
const EXPIRED = 'That took too long. Please try again.';
const NOT_RECOGNIZED =
  'Sage doesn’t recognise that passkey. Sign in another way, then add it in Settings.';

/**
 * Passkeys (WebAuthn). A passkey checks your face, fingerprint or PIN on
 * the device, so on its own it counts as both sign-in steps.
 */
@Injectable()
export class PasskeysService {
  constructor(
    @InjectDataSource() private readonly db: DataSource,
    private readonly sessions: SessionsService,
  ) {}

  private get passkeys() {
    return this.db.getRepository(Passkey);
  }
  private get challenges() {
    return this.db.getRepository(AuthChallenge);
  }

  count(userId: string) {
    return this.passkeys.countBy({ userId });
  }

  async list(userId: string): Promise<PasskeyView[]> {
    const rows = await this.passkeys.find({
      where: { userId },
      order: { createdAt: 'ASC' },
    });
    return rows.map((p) => ({
      id: p.id,
      label: p.label ?? 'Passkey',
      createdAt: p.createdAt.toISOString(),
      lastUsedAt: p.lastUsedAt?.toISOString() ?? null,
      synced: p.backedUp,
    }));
  }

  async rename(userId: string, id: string, label: string) {
    const { affected } = await this.passkeys.update({ id, userId }, { label });
    if (!affected) throw new NotFoundException('That passkey isn’t here.');
  }

  async remove(userId: string, id: string) {
    const { affected } = await this.passkeys.delete({ id, userId });
    if (!affected) throw new NotFoundException('That passkey isn’t here.');
  }

  removeAll(userId: string) {
    return this.passkeys.delete({ userId });
  }

  // ── Adding a passkey (signed in) ──

  async registrationOptions(auth: AuthUser): Promise<PasskeyOptions> {
    const existing = await this.passkeys.findBy({ userId: auth.id });
    const options = await generateRegistrationOptions({
      rpName: 'Sage',
      rpID: config.webauthn.rpId,
      userName: auth.email ?? auth.displayName,
      userDisplayName: auth.displayName,
      userID: new TextEncoder().encode(auth.id),
      attestationType: 'none',
      excludeCredentials: existing.map((p) => ({
        id: p.credentialId,
        transports: p.transports ?? undefined,
      })),
      authenticatorSelection: {
        residentKey: 'required',
        userVerification: 'preferred',
      },
    });
    const token = await this.newChallenge(
      ChallengeKind.PasskeyRegister,
      options.challenge,
      auth.id,
      auth.sessionId,
    );
    return { token, options: options as unknown as Record<string, unknown> };
  }

  async register(
    auth: AuthUser,
    token: string,
    credential: unknown,
    label: string | null,
  ): Promise<PasskeyView> {
    const row = await this.takeChallenge(token, ChallengeKind.PasskeyRegister);
    if (row.userId !== auth.id || row.sessionId !== auth.sessionId) {
      throw new GoneException(EXPIRED);
    }
    const result = await verifyRegistrationResponse({
      response: credential as RegistrationResponseJSON,
      expectedChallenge: row.webauthnChallenge!,
      expectedOrigin: config.webauthn.origins,
      expectedRPID: config.webauthn.rpId,
      requireUserVerification: false,
    }).catch(() => ({ verified: false as const }));
    if (!result.verified) {
      throw new BadRequestException('That passkey couldn’t be added.');
    }
    const info = result.registrationInfo;
    const saved = await this.passkeys.save(
      this.passkeys.create({
        userId: auth.id,
        credentialId: info.credential.id,
        publicKey: Buffer.from(info.credential.publicKey).toString('base64url'),
        counter: info.credential.counter,
        transports: info.credential.transports ?? null,
        backedUp: info.credentialBackedUp,
        label: label || 'Passkey',
      }),
    );
    return (await this.list(auth.id)).find((p) => p.id === saved.id)!;
  }

  // ── Using a passkey ──

  /** Options for navigator.credentials.get; only this user's passkeys if given. */
  async assertionOptions(userId: string | null) {
    const allow = userId ? await this.passkeys.findBy({ userId }) : [];
    return generateAuthenticationOptions({
      rpID: config.webauthn.rpId,
      userVerification: 'preferred',
      allowCredentials: allow.map((p) => ({
        id: p.credentialId,
        transports: p.transports ?? undefined,
      })),
    });
  }

  /**
   * Checks a passkey answer. Returns the user it belongs to, or null if it
   * isn't theirs or doesn't verify. `userId` limits it to one person.
   */
  async verify(
    credential: unknown,
    expectedChallenge: string,
    userId: string | null,
    requireUserVerification: boolean,
  ): Promise<string | null> {
    const response = credential as AuthenticationResponseJSON;
    const passkey = await this.passkeys.findOneBy({
      credentialId: response.id,
      ...(userId ? { userId } : {}),
    });
    if (!passkey) return null;
    const result = await verifyAuthenticationResponse({
      response,
      expectedChallenge,
      expectedOrigin: config.webauthn.origins,
      expectedRPID: config.webauthn.rpId,
      requireUserVerification,
      credential: {
        id: passkey.credentialId,
        publicKey: new Uint8Array(Buffer.from(passkey.publicKey, 'base64url')),
        counter: passkey.counter,
        transports: passkey.transports ?? undefined,
      },
    }).catch(() => null);
    if (!result?.verified) return null;
    await this.passkeys.update(passkey.id, {
      counter: result.authenticationInfo.newCounter,
      backedUp: result.authenticationInfo.credentialBackedUp,
      lastUsedAt: new Date(),
    });
    return passkey.userId;
  }

  /** Passkey alone, from the sign-in screen: the passkey says who you are. */
  async signInOptions(): Promise<PasskeyOptions> {
    const options = await generateAuthenticationOptions({
      rpID: config.webauthn.rpId,
      userVerification: 'required',
    });
    const token = await this.newChallenge(
      ChallengeKind.PasskeySignIn,
      options.challenge,
      null,
      null,
    );
    return { token, options: options as unknown as Record<string, unknown> };
  }

  async signIn(
    token: string,
    credential: unknown,
    deviceLabel: string | null,
  ): Promise<string> {
    const row = await this.takeChallenge(token, ChallengeKind.PasskeySignIn);
    const userId = await this.verify(
      credential,
      row.webauthnChallenge!,
      null,
      true,
    );
    if (
      !userId ||
      !(await this.db.getRepository(User).existsBy({ id: userId }))
    ) {
      throw new UnauthorizedException(NOT_RECOGNIZED);
    }
    return this.sessions.create(userId, deviceLabel, undefined, true);
  }

  private async newChallenge(
    kind: ChallengeKind,
    webauthnChallenge: string,
    userId: string | null,
    sessionId: string | null,
  ) {
    const token = randomBytes(32).toString('base64url');
    await this.challenges.insert({
      kind,
      userId,
      sessionId,
      tokenHash: sha256(token),
      webauthnChallenge,
      expiresAt: new Date(Date.now() + CHALLENGE_MS),
    });
    return token;
  }

  /** One use only: marks the challenge used before checking the answer. */
  private async takeChallenge(token: string, kind: ChallengeKind) {
    const row = await this.challenges.findOneBy({
      tokenHash: sha256(token),
      kind,
      usedAt: IsNull(),
    });
    if (!row || row.expiresAt <= new Date() || !row.webauthnChallenge) {
      throw new GoneException(EXPIRED);
    }
    const { affected } = await this.challenges.update(
      { id: row.id, usedAt: IsNull() },
      { usedAt: new Date() },
    );
    if (!affected) throw new GoneException(EXPIRED);
    return row;
  }
}
