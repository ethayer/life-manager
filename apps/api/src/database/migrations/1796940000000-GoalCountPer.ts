import type { MigrationInterface, QueryRunner } from 'typeorm';

/** A repeating task on a goal counts per week, month or year. */
export class GoalCountPer1796940000000 implements MigrationInterface {
  name = 'GoalCountPer1796940000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "tasks" ADD COLUMN "goal_count_per" varchar CHECK( "goal_count_per" IN ('week','month','year') ) NOT NULL DEFAULT ('week')`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "tasks" DROP COLUMN "goal_count_per"`);
  }
}
