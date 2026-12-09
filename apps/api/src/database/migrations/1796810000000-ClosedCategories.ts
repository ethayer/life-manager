import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Which categories each person closed on the Categories list. */
export class ClosedCategories1796810000000 implements MigrationInterface {
  name = 'ClosedCategories1796810000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" ADD COLUMN "closed_category_ids" text NOT NULL DEFAULT ('[]')`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" DROP COLUMN "closed_category_ids"`,
    );
  }
}
