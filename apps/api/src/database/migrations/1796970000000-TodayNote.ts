import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Each person's lasting note at the top of Today. */
export class TodayNote1796970000000 implements MigrationInterface {
  name = 'TodayNote1796970000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" ADD COLUMN "today_note" text`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "today_note"`);
  }
}
