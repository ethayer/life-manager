import type { MigrationInterface, QueryRunner } from 'typeorm';

/** A phrase can have its own icon; none means the leaf. */
export class PhraseIcons1796900000000 implements MigrationInterface {
  name = 'PhraseIcons1796900000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "affirmations" ADD COLUMN "icon" varchar(64)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "affirmations" DROP COLUMN "icon"`);
  }
}
