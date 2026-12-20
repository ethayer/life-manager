import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Tags have no colour, like categories (Erik, 2026-12-20). */
export class TagsWithoutColor1796930000000 implements MigrationInterface {
  name = 'TagsWithoutColor1796930000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "tags" DROP COLUMN "color"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "tags" ADD COLUMN "color" varchar(9)`);
  }
}
