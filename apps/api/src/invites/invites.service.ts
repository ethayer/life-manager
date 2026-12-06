import { createHash, randomBytes } from 'node:crypto';
import {
  ConflictException,
  ForbiddenException,
  GoneException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import {
  type acceptInviteSchema,
  can,
  type CreatedInvite,
  type createInviteSchema,
  HouseholdRole,
  INVITE_DAYS,
  InviteKind,
  type InvitePreview,
  type InviteView,
  Permission,
} from '@sage/shared';
import {
  DataSource,
  type EntityManager,
  type FindOptionsWhere,
  IsNull,
  MoreThan,
} from 'typeorm';
import type { z } from 'zod';
import type { AuthUser } from '../auth/auth-user.js';
import { hashPassword } from '../auth/password.js';
import { SessionsService } from '../auth/sessions.service.js';
import { Household } from '../households/household.entity.js';
import { MailService } from '../mail/mail.service.js';
import { inviteMail } from '../mail/templates.js';
import { seedUserDefaults } from '../users/user-defaults.js';
import { User } from '../users/user.entity.js';
import { Invite } from './invite.entity.js';

const hash = (token: string) =>
  createHash('sha256').update(token).digest('hex');

const NOT_VALID = 'This invitation has expired or has already been used.';

@Injectable()
export class InvitesService {
  constructor(
    @InjectDataSource() private readonly db: DataSource,
    private readonly sessions: SessionsService,
    private readonly mail: MailService,
  ) {}

  private repo(manager: EntityManager = this.db.manager) {
    return manager.getRepository(Invite);
  }

  private async view(invite: Invite): Promise<InviteView> {
    const creator = await this.db
      .getRepository(User)
      .findOneBy({ id: invite.createdByUserId });
    return {
      id: invite.id,
      kind: invite.kind,
      householdRole: invite.householdRole,
      displayName: invite.displayName,
      email: invite.email,
      createdByName: creator?.displayName ?? 'Someone',
      createdAt: invite.createdAt.toISOString(),
      expiresAt: invite.expiresAt.toISOString(),
    };
  }

  async create(
    user: AuthUser,
    input: z.output<typeof createInviteSchema>,
  ): Promise<CreatedInvite> {
    const newHousehold = input.kind === InviteKind.Household;
    const needed = newHousehold
      ? Permission.ServerHouseholds
      : Permission.HouseholdMembers;
    if (!can(user, needed)) {
      throw new ForbiddenException('That isn’t available to your role.');
    }
    const token = randomBytes(32).toString('base64url');
    const invite = await this.repo().save({
      kind: input.kind,
      householdId: newHousehold ? null : user.householdId,
      // Whoever starts a new household manages it.
      householdRole: newHousehold ? HouseholdRole.Manager : input.householdRole,
      createdByUserId: user.id,
      displayName: input.displayName ?? null,
      email: input.email ?? null,
      tokenHash: hash(token),
      expiresAt: new Date(Date.now() + INVITE_DAYS * 86_400_000),
    });
    const view = await this.view(invite);
    let emailed = false;
    if (input.sendEmail && invite.email && this.mail.enabled) {
      const household = invite.householdId
        ? await this.db
            .getRepository(Household)
            .findOneBy({ id: invite.householdId })
        : null;
      await this.mail
        .send(
          inviteMail(
            invite.email,
            user.displayName,
            household?.name ?? null,
            this.mail.link(`/invite/${token}`),
            INVITE_DAYS,
          ),
        )
        .then(() => (emailed = true))
        .catch(() => undefined);
    }
    return { ...view, token, emailed };
  }

  /** Open invites this person can see: their household's, plus new-household ones for admins. */
  async list(user: AuthUser): Promise<InviteView[]> {
    const open = {
      acceptedAt: IsNull(),
      revokedAt: IsNull(),
      expiresAt: MoreThan(new Date()),
    };
    const where: FindOptionsWhere<Invite>[] = [];
    if (can(user, Permission.HouseholdMembers)) {
      where.push({ ...open, householdId: user.householdId });
    }
    if (can(user, Permission.ServerHouseholds)) {
      where.push({ ...open, householdId: IsNull() });
    }
    if (!where.length) return [];
    const invites = await this.repo().find({
      where,
      order: { createdAt: 'DESC' },
    });
    return Promise.all(invites.map((i) => this.view(i)));
  }

  async revoke(user: AuthUser, id: string) {
    const invite = await this.repo().findOneBy({ id });
    const allowed =
      invite &&
      (invite.householdId === null
        ? can(user, Permission.ServerHouseholds)
        : invite.householdId === user.householdId &&
          can(user, Permission.HouseholdMembers));
    if (!allowed) throw new NotFoundException('That invitation wasn’t found.');
    await this.repo().update(invite.id, { revokedAt: new Date() });
  }

  private async findValid(token: string, manager?: EntityManager) {
    const invite = await this.repo(manager).findOneBy({
      tokenHash: hash(token),
    });
    if (!invite) throw new NotFoundException(NOT_VALID);
    if (
      invite.acceptedAt ||
      invite.revokedAt ||
      invite.expiresAt <= new Date()
    ) {
      throw new GoneException(NOT_VALID);
    }
    return invite;
  }

  async preview(token: string): Promise<InvitePreview> {
    const invite = await this.findValid(token);
    const household = invite.householdId
      ? await this.db
          .getRepository(Household)
          .findOneBy({ id: invite.householdId })
      : null;
    const { createdByName } = await this.view(invite);
    return {
      kind: invite.kind,
      householdName: household?.name ?? null,
      householdRole: invite.householdRole,
      invitedByName: createdByName,
      displayName: invite.displayName,
      email: invite.email,
    };
  }

  /** Creates the account (and household, if new) and returns a session token. */
  async accept(
    token: string,
    input: z.output<typeof acceptInviteSchema>,
    deviceLabel: string | null,
  ) {
    const passwordHash = await hashPassword(input.password);
    return this.db.transaction(async (manager) => {
      const invite = await this.findValid(token, manager);
      const users = manager.getRepository(User);
      if (await users.existsBy({ email: input.email })) {
        throw new ConflictException(
          'That email already has a Sage account. Sign in instead.',
        );
      }
      const householdId =
        invite.householdId ??
        (
          await manager.getRepository(Household).save({
            name: input.householdName ?? `${input.displayName}’s home`,
          })
        ).id;
      const user = await users.save({
        householdId,
        displayName: input.displayName,
        email: input.email,
        passwordHash,
        householdRole: invite.householdRole,
        timezone: input.timezone,
      });
      await seedUserDefaults(manager, user);
      await manager.getRepository(Invite).update(invite.id, {
        acceptedAt: new Date(),
        acceptedByUserId: user.id,
      });
      return this.sessions.create(user.id, deviceLabel, manager);
    });
  }
}
