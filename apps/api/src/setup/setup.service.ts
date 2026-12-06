import { randomInt, timingSafeEqual } from 'node:crypto';
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import {
  HouseholdRole,
  ServerRole,
  type setupRequestSchema,
} from '@sage/shared';
import { DataSource } from 'typeorm';
import type { z } from 'zod';
import { hashPassword } from '../auth/password.js';
import { SessionsService } from '../auth/sessions.service.js';
import { config } from '../config.js';
import { Household } from '../households/household.entity.js';
import { seedUserDefaults } from '../users/user-defaults.js';
import { User } from '../users/user.entity.js';

/** No 0/O or 1/I/L, so the code is easy to read off a log. */
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const normalize = (code: string) =>
  code.toUpperCase().replace(/[^A-Z0-9]/g, '');

/**
 * First run. While the server has no users, anyone holding the one-time code
 * can create the first household and its admin. After that, setup is closed.
 */
@Injectable()
export class SetupService implements OnApplicationBootstrap {
  private readonly logger = new Logger('Setup');
  private code: string | null = config.setupCode;

  constructor(
    @InjectDataSource() private readonly db: DataSource,
    private readonly sessions: SessionsService,
  ) {}

  async onApplicationBootstrap() {
    if (!(await this.needsSetup())) return;
    if (this.code) {
      this.logger.warn('Sage needs setting up. Use the code from SETUP_CODE.');
      return;
    }
    const raw = Array.from(
      { length: 8 },
      () => ALPHABET[randomInt(ALPHABET.length)],
    ).join('');
    this.code = `${raw.slice(0, 4)}-${raw.slice(4)}`;
    this.logger.warn(
      `Sage needs setting up. One-time setup code: ${this.code}`,
    );
  }

  async needsSetup() {
    return (await this.db.getRepository(User).count()) === 0;
  }

  /** Returns the new admin's session token. */
  async run(
    input: z.output<typeof setupRequestSchema>,
    deviceLabel: string | null,
  ) {
    if (!(await this.needsSetup())) {
      throw new ConflictException('Sage is already set up.');
    }
    const expected = Buffer.from(normalize(this.code ?? ''));
    const given = Buffer.from(normalize(input.code));
    if (
      !expected.length ||
      given.length !== expected.length ||
      !timingSafeEqual(given, expected)
    ) {
      throw new ForbiddenException('That setup code doesn’t match.');
    }
    const passwordHash = await hashPassword(input.password);

    const token = await this.db.transaction(async (manager) => {
      // Checked again inside the transaction, so two tabs can't both win.
      if ((await manager.getRepository(User).count()) > 0) {
        throw new ConflictException('Sage is already set up.');
      }
      const household = await manager.getRepository(Household).save({
        name: input.householdName ?? `${input.displayName}’s home`,
      });
      const user = await manager.getRepository(User).save({
        householdId: household.id,
        displayName: input.displayName,
        email: input.email,
        passwordHash,
        serverRole: ServerRole.Admin,
        householdRole: HouseholdRole.Manager,
        timezone: input.timezone,
      });
      await seedUserDefaults(manager, user);
      return this.sessions.create(user.id, deviceLabel, manager);
    });

    this.code = null;
    this.logger.log('Setup finished. The setup code no longer works.');
    return token;
  }
}
