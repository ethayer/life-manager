import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CheckboxShape1796790000000 implements MigrationInterface {
  name = 'CheckboxShape1796790000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" ADD COLUMN "checkbox_shape" varchar CHECK( "checkbox_shape" IN ('square','soft','rounded','circle') ) NOT NULL DEFAULT ('soft')`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "checkbox_shape"`);
  }
}
