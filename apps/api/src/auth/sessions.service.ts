import { createHash, randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { canViewAs, VIEW_AS_MINUTES } from '@sage/shared';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, type EntityManager, IsNull, Not } from 'typeorm';
import { AuditAction } from '../audit/audit-event.entity.js';
import { audit } from '../audit/audit.js';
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
    if (Date.now() - session.lastSeenAt.getTime() > TOUCH_MS) {
      await this.db
        .getRepository(Session)
        .update(session.id, { lastSeenAt: new Date() });
    }
    if (session.viewingAsUserId) {
      const viewing = await this.viewing(session, user);
      if (viewing) return viewing;
    }
    return toAuthUser(user, await this.householdOf(user), session.id);
  }

  private householdOf(user: User) {
    return this.db
      .getRepository(Household)
      .findOneByOrFail({ id: user.householdId });
  }

  /**
   * An admin viewing the app as someone: the request runs as that person,
   * marked so nothing can be changed. Ends itself when the time is up, or
   * if either person's role no longer allows it.
   */
  private async viewing(session: Session, admin: User) {
    const started = session.viewingStartedAt?.getTime() ?? 0;
    const until = started + VIEW_AS_MINUTES * 60_000;
    const target = await this.db
      .getRepository(User)
      .findOneBy({ id: session.viewingAsUserId! });
    if (target && Date.now() < until && canViewAs(admin, target)) {
      return toAuthUser(target, await this.householdOf(target), session.id, {
        id: admin.id,
        displayName: admin.displayName,
        until: new Date(until).toISOString(),
      });
    }
    await this.stopViewing(
      session.id,
      admin.id,
      session.viewingAsUserId!,
      Date.now() >= until ? 'timed out' : 'no longer allowed',
    );
    return null;
  }

  /** Starts viewing the app as someone, on this session. */
  async startViewing(sessionId: string, adminId: string, targetId: string) {
    await this.db.transaction(async (m) => {
      await m.getRepository(Session).update(sessionId, {
        viewingAsUserId: targetId,
        viewingStartedAt: new Date(),
      });
      await audit(m, adminId, AuditAction.ViewAsStarted, targetId);
    });
  }

  async stopViewing(
    sessionId: string,
    adminId: string,
    targetId: string,
    why = 'exit',
  ) {
    await this.db.transaction(async (m) => {
      // Only the request that actually ends it writes the log line.
      const { affected } = await m
        .getRepository(Session)
        .update(
          { id: sessionId, viewingAsUserId: Not(IsNull()) },
          { viewingAsUserId: null, viewingStartedAt: null },
        );
      if (affected) {
        await audit(m, adminId, AuditAction.ViewAsEnded, targetId, why);
      }
    });
  }

  async revoke(sessionId: string) {
    await this.db
      .getRepository(Session)
      .update(sessionId, { revokedAt: new Date() });
  }
}
