import { createHash, randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, type EntityManager, IsNull } from 'typeorm';
import { Household } from '../households/household.entity.js';
import { User } from '../users/user.entity.js';
import { type AuthUser, toAuthUser } from './auth-user.js';
import { Session } from './session.entity.js';

export const SESSION_COOKIE = 'sage_session';
/** Long-lived, because the installed app should stay signed in. */
export const SESSION_DAYS = 365;
/** Only write lastSeenAt this often, to keep reads cheap. */
const TOUCH_MS = 60 * 60 * 1000;

const hash = (token: string) =>
  createHash('sha256').update(token).digest('hex');

@Injectable()
export class SessionsService {
  constructor(@InjectDataSource() private readonly db: DataSource) {}

  /** Creates a session and returns the token for the cookie. */
  async create(
    userId: string,
    label: string | null,
    manager: EntityManager = this.db.manager,
    /** The person just passed a second step, so sensitive changes are open for a while. */
    stepUp = false,
  ) {
    const token = randomBytes(48).toString('base64url');
    const now = new Date();
    await manager.getRepository(Session).insert({
      userId,
      tokenHash: hash(token),
      label: label?.slice(0, 120) ?? null,
      lastSeenAt: now,
      stepUpAt: stepUp ? now : null,
      expiresAt: new Date(now.getTime() + SESSION_DAYS * 86_400_000),
    });
    return token;
  }

  async resolve(token: string): Promise<AuthUser | null> {
    const session = await this.db.getRepository(Session).findOne({
      where: { tokenHash: hash(token), revokedAt: IsNull() },
    });
    if (!session || session.expiresAt.getTime() < Date.now()) return null;
    const user = await this.db
      .getRepository(User)
      .findOneBy({ id: session.userId });
    if (!user) return null;
    const household = await this.db.getRepository(Household).findOneByOrFail({
      id: user.householdId,
    });
    if (Date.now() - session.lastSeenAt.getTime() > TOUCH_MS) {
      await this.db
        .getRepository(Session)
        .update(session.id, { lastSeenAt: new Date() });
    }
    return toAuthUser(user, household, session.id);
  }

  async revoke(sessionId: string) {
    await this.db
      .getRepository(Session)
      .update(sessionId, { revokedAt: new Date() });
  }
}
