import type { MigrationInterface, QueryRunner } from 'typeorm';

/** The day each step was ticked, so a repeating task's steps start fresh. */
export class StepDoneOn1796950000000 implements MigrationInterface {
  name = 'StepDoneOn1796950000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "sub_tasks" ADD COLUMN "done_on" date`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "sub_tasks" DROP COLUMN "done_on"`);
  }
}
