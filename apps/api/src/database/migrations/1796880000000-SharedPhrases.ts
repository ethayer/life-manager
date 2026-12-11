import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Kind phrases become one set per household, looked after by its
 * Managers. Everyone's own copies fold into it: where several people have
 * the same phrase, the oldest copy stays. Devices are told about every
 * phrase that changed or went, so they catch up on their next pull.
 */
export class SharedPhrases1796880000000 implements MigrationInterface {
  name = 'SharedPhrases1796880000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `INSERT INTO "changes" ("household_id", "entity", "entity_id") SELECT "household_id", 'affirmation', "id" FROM "affirmations" WHERE "owner_user_id" IS NOT NULL`,
    );
    // Keep one of each phrase: a shared one first, then the oldest.
    await queryRunner.query(
      `DELETE FROM "affirmations" WHERE "owner_user_id" IS NOT NULL AND EXISTS (SELECT 1 FROM "affirmations" "b" WHERE "b"."household_id" = "affirmations"."household_id" AND "b"."bucket" = "affirmations"."bucket" AND "b"."text" = "affirmations"."text" AND "b"."id" <> "affirmations"."id" AND ("b"."owner_user_id" IS NULL OR "b"."created_at" < "affirmations"."created_at" OR ("b"."created_at" = "affirmations"."created_at" AND "b"."id" < "affirmations"."id")))`,
    );
    await queryRunner.query(
      `UPDATE "affirmations" SET "owner_user_id" = NULL WHERE "owner_user_id" IS NOT NULL`,
    );
  }

  public async down(): Promise<void> {
    // Who each phrase once belonged to isn't kept; they stay shared.
  }
}
