import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Each goal picks how its tasks are laid out, and keeps its own order. */
export class GoalTaskOrder1796960000000 implements MigrationInterface {
  name = 'GoalTaskOrder1796960000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "goals" ADD COLUMN "task_view" varchar CHECK( "task_view" IN ('order','due','priority','category') ) NOT NULL DEFAULT ('order')`,
    );
    await queryRunner.query(
      `ALTER TABLE "tasks" ADD COLUMN "goal_sort_order" integer`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "tasks" DROP COLUMN "goal_sort_order"`,
    );
    await queryRunner.query(`ALTER TABLE "goals" DROP COLUMN "task_view"`);
  }
}
