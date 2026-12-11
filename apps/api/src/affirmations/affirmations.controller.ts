import { Controller, Get } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { AffirmationBucket, type DailyAffirmation } from '@sage/shared';
import { DataSource, In, IsNull } from 'typeorm';
import type { AuthUser } from '../auth/auth-user.js';
import { CurrentUser } from '../auth/decorators.js';
import { Affirmation } from './affirmation.entity.js';
import { localDate, pickForDay, seasonOf } from './daily.js';

@Controller('affirmations')
export class AffirmationsController {
  constructor(@InjectDataSource() private readonly db: DataSource) {}

  /** One kind line for Today: yours or the household's, fitting the season. */
  @Get('today')
  async today(@CurrentUser() user: AuthUser): Promise<DailyAffirmation> {
    const date = localDate(user.timezone);
    const season = seasonOf(date);
    const rows = await this.db.getRepository(Affirmation).find({
      where: [
        {
          householdId: user.householdId,
          ownerUserId: user.id,
          enabled: true,
          bucket: In([
            AffirmationBucket.Encouragement,
            AffirmationBucket.Reminder,
          ]),
        },
        {
          householdId: user.householdId,
          ownerUserId: IsNull(),
          enabled: true,
          bucket: In([
            AffirmationBucket.Encouragement,
            AffirmationBucket.Reminder,
          ]),
        },
      ],
    });
    const fits = rows.filter(
      (a) =>
        !a.conditions.seasons?.length || a.conditions.seasons.includes(season),
    );
    return { text: pickForDay(fits, date)?.text ?? null };
  }
}
