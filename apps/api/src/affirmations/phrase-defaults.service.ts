import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DEFAULT_AFFIRMATIONS } from '@sage/shared';
import { type DataSource, In } from 'typeorm';
import { Household } from '../households/household.entity.js';
import { Change } from '../sync/change.entity.js';
import { Affirmation } from './affirmation.entity.js';

/**
 * Gives every household any starting phrase it has never had, so new ones
 * written into the app reach people who signed up earlier. A phrase that
 * was edited, turned off or archived keeps its key and is left alone.
 * Runs once as the server starts.
 */
@Injectable()
export class PhraseDefaultsService implements OnApplicationBootstrap {
  private readonly logger = new Logger('Phrases');

  constructor(@InjectDataSource() private readonly db: DataSource) {}

  async onApplicationBootstrap() {
    const added = await this.topUp();
    if (added) this.logger.log(`Added ${added} starting phrases.`);
  }

  /** Adds missing starting phrases to every household; returns how many. */
  async topUp(): Promise<number> {
    const households = await this.db
      .getRepository(Household)
      .find({ select: { id: true } });
    let added = 0;
    for (const { id: householdId } of households) {
      await this.db.transaction(async (m) => {
        const repo = m.getRepository(Affirmation);
        const had = await repo.find({
          select: { defaultKey: true },
          where: {
            householdId,
            defaultKey: In(DEFAULT_AFFIRMATIONS.map((a) => a.key)),
          },
          withDeleted: true,
        });
        const keys = new Set(had.map((a) => a.defaultKey));
        const missing = DEFAULT_AFFIRMATIONS.filter((a) => !keys.has(a.key));
        if (!missing.length) return;
        const rows = missing.map((a) =>
          repo.create({
            householdId,
            ownerUserId: null,
            bucket: a.bucket,
            text: a.text,
            conditions: a.conditions ?? {},
            icon: a.icon ?? null,
            defaultKey: a.key,
          }),
        );
        await repo.save(rows);
        await m.getRepository(Change).insert(
          rows.map((r) => ({
            householdId,
            entity: 'affirmation',
            entityId: r.id,
          })),
        );
        added += rows.length;
      });
    }
    return added;
  }
}
