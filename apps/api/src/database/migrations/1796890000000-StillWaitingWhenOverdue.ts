import type { MigrationInterface, QueryRunner } from 'typeorm';

const TEXT = 'A few things are still waiting, whenever you’re ready.';

/**
 * The starting "still waiting" reminder now shows only when something is
 * overdue. Changed only where it was never edited.
 */
export class StillWaitingWhenOverdue1796890000000 implements MigrationInterface {
  name = 'StillWaitingWhenOverdue1796890000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const where = `"default_key" = 'reminder.stillWaiting' AND "text" = ? AND "conditions" = '{}'`;
    await queryRunner.query(
      `INSERT INTO "changes" ("household_id", "entity", "entity_id") SELECT "household_id", 'affirmation', "id" FROM "affirmations" WHERE ${where}`,
      [TEXT],
    );
    await queryRunner.query(
      `UPDATE "affirmations" SET "conditions" = '{"overdue":true}', "version" = "version" + 1 WHERE ${where}`,
      [TEXT],
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "affirmations" SET "conditions" = '{}' WHERE "default_key" = 'reminder.stillWaiting' AND "conditions" = '{"overdue":true}'`,
    );
  }
}
