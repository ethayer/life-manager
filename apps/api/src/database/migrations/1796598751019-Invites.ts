import type { MigrationInterface, QueryRunner } from 'typeorm';

export class Invites1796598751019 implements MigrationInterface {
  name = 'Invites1796598751019';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "invites" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar, "kind" varchar CHECK( "kind" IN ('member','household') ) NOT NULL, "household_role" varchar CHECK( "household_role" IN ('manager','member') ) NOT NULL DEFAULT ('member'), "created_by_user_id" varchar NOT NULL, "display_name" varchar(120), "email" varchar(254), "token_hash" varchar(64) NOT NULL, "expires_at" datetime NOT NULL, "accepted_at" datetime, "accepted_by_user_id" varchar, "revoked_at" datetime)`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ec936876604b1ce43039b2c0df" ON "invites" ("household_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_6ede84a7e396cb83c8ae2e7fc6" ON "invites" ("created_by_user_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_0843131f4ae91435709527a4f1" ON "invites" ("token_hash") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_bd01192ca93d45590bbc997b3c" ON "invites" ("accepted_by_user_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_ec936876604b1ce43039b2c0df"`);
    await queryRunner.query(`DROP INDEX "IDX_6ede84a7e396cb83c8ae2e7fc6"`);
    await queryRunner.query(`DROP INDEX "IDX_0843131f4ae91435709527a4f1"`);
    await queryRunner.query(`DROP INDEX "IDX_bd01192ca93d45590bbc997b3c"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_invites" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar, "kind" varchar CHECK( "kind" IN ('member','household') ) NOT NULL, "household_role" varchar CHECK( "household_role" IN ('manager','member') ) NOT NULL DEFAULT ('member'), "created_by_user_id" varchar NOT NULL, "display_name" varchar(120), "email" varchar(254), "token_hash" varchar(64) NOT NULL, "expires_at" datetime NOT NULL, "accepted_at" datetime, "accepted_by_user_id" varchar, "revoked_at" datetime, CONSTRAINT "FK_ec936876604b1ce43039b2c0df0" FOREIGN KEY ("household_id") REFERENCES "households" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_6ede84a7e396cb83c8ae2e7fc62" FOREIGN KEY ("created_by_user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_bd01192ca93d45590bbc997b3cd" FOREIGN KEY ("accepted_by_user_id") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_invites"("id", "created_at", "updated_at", "household_id", "kind", "household_role", "created_by_user_id", "display_name", "email", "token_hash", "expires_at", "accepted_at", "accepted_by_user_id", "revoked_at") SELECT "id", "created_at", "updated_at", "household_id", "kind", "household_role", "created_by_user_id", "display_name", "email", "token_hash", "expires_at", "accepted_at", "accepted_by_user_id", "revoked_at" FROM "invites"`,
    );
    await queryRunner.query(`DROP TABLE "invites"`);
    await queryRunner.query(
      `ALTER TABLE "temporary_invites" RENAME TO "invites"`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ec936876604b1ce43039b2c0df" ON "invites" ("household_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_6ede84a7e396cb83c8ae2e7fc6" ON "invites" ("created_by_user_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_0843131f4ae91435709527a4f1" ON "invites" ("token_hash") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_bd01192ca93d45590bbc997b3c" ON "invites" ("accepted_by_user_id") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_bd01192ca93d45590bbc997b3c"`);
    await queryRunner.query(`DROP INDEX "IDX_0843131f4ae91435709527a4f1"`);
    await queryRunner.query(`DROP INDEX "IDX_6ede84a7e396cb83c8ae2e7fc6"`);
    await queryRunner.query(`DROP INDEX "IDX_ec936876604b1ce43039b2c0df"`);
    await queryRunner.query(
      `ALTER TABLE "invites" RENAME TO "temporary_invites"`,
    );
    await queryRunner.query(
      `CREATE TABLE "invites" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar, "kind" varchar CHECK( "kind" IN ('member','household') ) NOT NULL, "household_role" varchar CHECK( "household_role" IN ('manager','member') ) NOT NULL DEFAULT ('member'), "created_by_user_id" varchar NOT NULL, "display_name" varchar(120), "email" varchar(254), "token_hash" varchar(64) NOT NULL, "expires_at" datetime NOT NULL, "accepted_at" datetime, "accepted_by_user_id" varchar, "revoked_at" datetime)`,
    );
    await queryRunner.query(
      `INSERT INTO "invites"("id", "created_at", "updated_at", "household_id", "kind", "household_role", "created_by_user_id", "display_name", "email", "token_hash", "expires_at", "accepted_at", "accepted_by_user_id", "revoked_at") SELECT "id", "created_at", "updated_at", "household_id", "kind", "household_role", "created_by_user_id", "display_name", "email", "token_hash", "expires_at", "accepted_at", "accepted_by_user_id", "revoked_at" FROM "temporary_invites"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_invites"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_bd01192ca93d45590bbc997b3c" ON "invites" ("accepted_by_user_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_0843131f4ae91435709527a4f1" ON "invites" ("token_hash") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_6ede84a7e396cb83c8ae2e7fc6" ON "invites" ("created_by_user_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ec936876604b1ce43039b2c0df" ON "invites" ("household_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_bd01192ca93d45590bbc997b3c"`);
    await queryRunner.query(`DROP INDEX "IDX_0843131f4ae91435709527a4f1"`);
    await queryRunner.query(`DROP INDEX "IDX_6ede84a7e396cb83c8ae2e7fc6"`);
    await queryRunner.query(`DROP INDEX "IDX_ec936876604b1ce43039b2c0df"`);
    await queryRunner.query(`DROP TABLE "invites"`);
  }
}
