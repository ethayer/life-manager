import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Each category's icon gets a weight, thin to duotone. */
export class CategoryIconWeight1796820000000 implements MigrationInterface {
  name = 'CategoryIconWeight1796820000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "categories" ADD COLUMN "icon_weight" varchar CHECK( "icon_weight" IN ('thin','light','regular','bold','fill','duotone') ) NOT NULL DEFAULT ('duotone')`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "categories" DROP COLUMN "icon_weight"`,
    );
  }
}
