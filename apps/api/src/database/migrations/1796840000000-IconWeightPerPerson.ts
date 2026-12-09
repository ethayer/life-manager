import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Icon weight moves from each category to each person: one choice for
 * every category icon they see.
 */
export class IconWeightPerPerson1796840000000 implements MigrationInterface {
  name = 'IconWeightPerPerson1796840000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" ADD COLUMN "icon_weight" varchar CHECK( "icon_weight" IN ('thin','light','regular','bold','fill','duotone') ) NOT NULL DEFAULT ('duotone')`,
    );
    await queryRunner.query(
      `ALTER TABLE "categories" DROP COLUMN "icon_weight"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "categories" ADD COLUMN "icon_weight" varchar CHECK( "icon_weight" IN ('thin','light','regular','bold','fill','duotone') ) NOT NULL DEFAULT ('duotone')`,
    );
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "icon_weight"`);
  }
}
