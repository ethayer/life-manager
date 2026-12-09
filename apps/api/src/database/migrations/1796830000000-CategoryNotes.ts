import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Categories get notes, beside their short description. */
export class CategoryNotes1796830000000 implements MigrationInterface {
  name = 'CategoryNotes1796830000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "categories" ADD COLUMN "notes" text`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "categories" DROP COLUMN "notes"`);
  }
}
