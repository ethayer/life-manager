import type { MigrationInterface, QueryRunner } from 'typeorm';

export class RolesAndSessions1796596440468 implements MigrationInterface {
  name = 'RolesAndSessions1796596440468';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "sessions" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "user_id" varchar NOT NULL, "token_hash" varchar(64) NOT NULL, "label" varchar(120), "last_seen_at" datetime NOT NULL, "expires_at" datetime NOT NULL, "revoked_at" datetime)`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_085d540d9f418cfbdc7bd55bb1" ON "sessions" ("user_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_abaa9e068cdd390bc5210f7988" ON "sessions" ("token_hash") `,
    );
    await queryRunner.query(
      `CREATE TABLE "server_settings" ("key" varchar(64) PRIMARY KEY NOT NULL, "value" text NOT NULL, "updated_at" datetime NOT NULL DEFAULT (datetime('now')))`,
    );
    await queryRunner.query(`DROP INDEX "IDX_97672ac88f789774dd47f7c8be"`);
    await queryRunner.query(`DROP INDEX "IDX_a5a4e0571994849d6d4b868108"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_users" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "display_name" varchar(120) NOT NULL, "email" varchar(254), "password_hash" varchar, "totp_secret" varchar, "timezone" varchar(64) NOT NULL DEFAULT ('UTC'), "theme" varchar CHECK( "theme" IN ('meadow','evening','shoreline') ) NOT NULL DEFAULT ('meadow'), CONSTRAINT "FK_a5a4e0571994849d6d4b8681089" FOREIGN KEY ("household_id") REFERENCES "households" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_users"("id", "created_at", "updated_at", "household_id", "display_name", "email", "password_hash", "totp_secret", "timezone", "theme") SELECT "id", "created_at", "updated_at", "household_id", "display_name", "email", "password_hash", "totp_secret", "timezone", "theme" FROM "users"`,
    );
    await queryRunner.query(`DROP TABLE "users"`);
    await queryRunner.query(`ALTER TABLE "temporary_users" RENAME TO "users"`);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_97672ac88f789774dd47f7c8be" ON "users" ("email") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_a5a4e0571994849d6d4b868108" ON "users" ("household_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_97672ac88f789774dd47f7c8be"`);
    await queryRunner.query(`DROP INDEX "IDX_a5a4e0571994849d6d4b868108"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_users" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "display_name" varchar(120) NOT NULL, "email" varchar(254), "password_hash" varchar, "totp_secret" varchar, "timezone" varchar(64) NOT NULL DEFAULT ('UTC'), "theme" varchar CHECK( "theme" IN ('meadow','evening','shoreline') ) NOT NULL DEFAULT ('meadow'), "server_role" varchar CHECK( "server_role" IN ('admin') ), "household_role" varchar CHECK( "household_role" IN ('manager','member') ) NOT NULL DEFAULT ('member'), "kind" varchar CHECK( "kind" IN ('adult','child') ) NOT NULL DEFAULT ('adult'), CONSTRAINT "FK_a5a4e0571994849d6d4b8681089" FOREIGN KEY ("household_id") REFERENCES "households" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_users"("id", "created_at", "updated_at", "household_id", "display_name", "email", "password_hash", "totp_secret", "timezone", "theme") SELECT "id", "created_at", "updated_at", "household_id", "display_name", "email", "password_hash", "totp_secret", "timezone", "theme" FROM "users"`,
    );
    await queryRunner.query(`DROP TABLE "users"`);
    await queryRunner.query(`ALTER TABLE "temporary_users" RENAME TO "users"`);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_97672ac88f789774dd47f7c8be" ON "users" ("email") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_a5a4e0571994849d6d4b868108" ON "users" ("household_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_085d540d9f418cfbdc7bd55bb1"`);
    await queryRunner.query(`DROP INDEX "IDX_abaa9e068cdd390bc5210f7988"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_sessions" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "user_id" varchar NOT NULL, "token_hash" varchar(64) NOT NULL, "label" varchar(120), "last_seen_at" datetime NOT NULL, "expires_at" datetime NOT NULL, "revoked_at" datetime, CONSTRAINT "FK_085d540d9f418cfbdc7bd55bb19" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_sessions"("id", "created_at", "updated_at", "user_id", "token_hash", "label", "last_seen_at", "expires_at", "revoked_at") SELECT "id", "created_at", "updated_at", "user_id", "token_hash", "label", "last_seen_at", "expires_at", "revoked_at" FROM "sessions"`,
    );
    await queryRunner.query(`DROP TABLE "sessions"`);
    await queryRunner.query(
      `ALTER TABLE "temporary_sessions" RENAME TO "sessions"`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_085d540d9f418cfbdc7bd55bb1" ON "sessions" ("user_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_abaa9e068cdd390bc5210f7988" ON "sessions" ("token_hash") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_abaa9e068cdd390bc5210f7988"`);
    await queryRunner.query(`DROP INDEX "IDX_085d540d9f418cfbdc7bd55bb1"`);
    await queryRunner.query(
      `ALTER TABLE "sessions" RENAME TO "temporary_sessions"`,
    );
    await queryRunner.query(
      `CREATE TABLE "sessions" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "user_id" varchar NOT NULL, "token_hash" varchar(64) NOT NULL, "label" varchar(120), "last_seen_at" datetime NOT NULL, "expires_at" datetime NOT NULL, "revoked_at" datetime)`,
    );
    await queryRunner.query(
      `INSERT INTO "sessions"("id", "created_at", "updated_at", "user_id", "token_hash", "label", "last_seen_at", "expires_at", "revoked_at") SELECT "id", "created_at", "updated_at", "user_id", "token_hash", "label", "last_seen_at", "expires_at", "revoked_at" FROM "temporary_sessions"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_sessions"`);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_abaa9e068cdd390bc5210f7988" ON "sessions" ("token_hash") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_085d540d9f418cfbdc7bd55bb1" ON "sessions" ("user_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_a5a4e0571994849d6d4b868108"`);
    await queryRunner.query(`DROP INDEX "IDX_97672ac88f789774dd47f7c8be"`);
    await queryRunner.query(`ALTER TABLE "users" RENAME TO "temporary_users"`);
    await queryRunner.query(
      `CREATE TABLE "users" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "display_name" varchar(120) NOT NULL, "email" varchar(254), "password_hash" varchar, "totp_secret" varchar, "timezone" varchar(64) NOT NULL DEFAULT ('UTC'), "theme" varchar CHECK( "theme" IN ('meadow','evening','shoreline') ) NOT NULL DEFAULT ('meadow'), CONSTRAINT "FK_a5a4e0571994849d6d4b8681089" FOREIGN KEY ("household_id") REFERENCES "households" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "users"("id", "created_at", "updated_at", "household_id", "display_name", "email", "password_hash", "totp_secret", "timezone", "theme") SELECT "id", "created_at", "updated_at", "household_id", "display_name", "email", "password_hash", "totp_secret", "timezone", "theme" FROM "temporary_users"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_users"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_a5a4e0571994849d6d4b868108" ON "users" ("household_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_97672ac88f789774dd47f7c8be" ON "users" ("email") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_a5a4e0571994849d6d4b868108"`);
    await queryRunner.query(`DROP INDEX "IDX_97672ac88f789774dd47f7c8be"`);
    await queryRunner.query(`ALTER TABLE "users" RENAME TO "temporary_users"`);
    await queryRunner.query(
      `CREATE TABLE "users" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "display_name" varchar(120) NOT NULL, "email" varchar(254), "password_hash" varchar, "role" varchar CHECK( "role" IN ('adult','child') ) NOT NULL DEFAULT ('adult'), "totp_secret" varchar, "timezone" varchar(64) NOT NULL DEFAULT ('UTC'), "theme" varchar CHECK( "theme" IN ('meadow','evening','shoreline') ) NOT NULL DEFAULT ('meadow'), CONSTRAINT "FK_a5a4e0571994849d6d4b8681089" FOREIGN KEY ("household_id") REFERENCES "households" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "users"("id", "created_at", "updated_at", "household_id", "display_name", "email", "password_hash", "totp_secret", "timezone", "theme") SELECT "id", "created_at", "updated_at", "household_id", "display_name", "email", "password_hash", "totp_secret", "timezone", "theme" FROM "temporary_users"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_users"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_a5a4e0571994849d6d4b868108" ON "users" ("household_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_97672ac88f789774dd47f7c8be" ON "users" ("email") `,
    );
    await queryRunner.query(`DROP TABLE "server_settings"`);
    await queryRunner.query(`DROP INDEX "IDX_abaa9e068cdd390bc5210f7988"`);
    await queryRunner.query(`DROP INDEX "IDX_085d540d9f418cfbdc7bd55bb1"`);
    await queryRunner.query(`DROP TABLE "sessions"`);
  }
}
