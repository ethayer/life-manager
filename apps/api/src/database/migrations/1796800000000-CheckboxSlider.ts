import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Checkbox shape becomes a roundness slider, plus a choice of check mark. */
export class CheckboxSlider1796800000000 implements MigrationInterface {
  name = 'CheckboxSlider1796800000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" ADD COLUMN "checkbox_roundness" integer NOT NULL DEFAULT (22)`,
    );
    await queryRunner.query(
      `UPDATE "users" SET "checkbox_roundness" = CASE "checkbox_shape" WHEN 'square' THEN 4 WHEN 'rounded' THEN 36 WHEN 'circle' THEN 50 ELSE 22 END`,
    );
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "checkbox_shape"`);
    await queryRunner.query(
      `ALTER TABLE "users" ADD COLUMN "check_style" varchar CHECK( "check_style" IN ('check','soft','dot','leaf') ) NOT NULL DEFAULT ('check')`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "check_style"`);
    await queryRunner.query(
      `ALTER TABLE "users" ADD COLUMN "checkbox_shape" varchar CHECK( "checkbox_shape" IN ('square','soft','rounded','circle') ) NOT NULL DEFAULT ('soft')`,
    );
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "checkbox_roundness"`);
  }
}
