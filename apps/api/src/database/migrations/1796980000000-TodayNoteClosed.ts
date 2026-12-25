import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Whether each person's note on Today is folded to a quiet line. */
export class TodayNoteClosed1796980000000 implements MigrationInterface {
  name = 'TodayNoteClosed1796980000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" ADD COLUMN "today_note_closed" boolean NOT NULL DEFAULT (0)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" DROP COLUMN "today_note_closed"`,
    );
  }
}
