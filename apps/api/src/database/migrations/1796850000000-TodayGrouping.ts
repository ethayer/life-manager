import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Each person's choice of how the Today list is grouped. */
export class TodayGrouping1796850000000 implements MigrationInterface {
  name = 'TodayGrouping1796850000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" ADD COLUMN "today_grouping" varchar CHECK( "today_grouping" IN ('day','priority','category') ) NOT NULL DEFAULT ('day')`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "today_grouping"`);
  }
}
