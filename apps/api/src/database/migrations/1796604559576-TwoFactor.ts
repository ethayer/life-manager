import type { MigrationInterface, QueryRunner } from 'typeorm';

export class TwoFactor1796604559576 implements MigrationInterface {
  name = 'TwoFactor1796604559576';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "auth_challenges" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "user_id" varchar NOT NULL, "kind" varchar CHECK( "kind" IN ('signIn','stepUp') ) NOT NULL, "token_hash" varchar(64), "session_id" varchar, "first_factor" varchar CHECK( "first_factor" IN ('password','email') ), "email_code_hash" varchar(64), "email_code_expires_at" datetime, "attempts" integer NOT NULL DEFAULT (0), "expires_at" datetime NOT NULL, "used_at" datetime)`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ce2bfa62e2ffd702457bc39b7e" ON "auth_challenges" ("user_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_ccfdede657a422a4fb361cdefa" ON "auth_challenges" ("token_hash") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_5ff5304a4a9f6281ed1f054b9f" ON "auth_challenges" ("session_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "recovery_codes" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "user_id" varchar NOT NULL, "code_hash" varchar(64) NOT NULL, "used_at" datetime)`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_fb82b2ac740ca095b617afad03" ON "recovery_codes" ("user_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_a5a4e0571994849d6d4b868108"`);
    await queryRunner.query(`DROP INDEX "IDX_97672ac88f789774dd47f7c8be"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_users" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "display_name" varchar(120) NOT NULL, "email" varchar(254), "password_hash" varchar, "totp_secret" varchar, "timezone" varchar(64) NOT NULL DEFAULT ('UTC'), "theme" varchar CHECK( "theme" IN ('meadow','evening','shoreline') ) NOT NULL DEFAULT ('meadow'), "server_role" varchar CHECK( "server_role" IN ('admin') ), "household_role" varchar CHECK( "household_role" IN ('manager','member') ) NOT NULL DEFAULT ('member'), "kind" varchar CHECK( "kind" IN ('adult','child') ) NOT NULL DEFAULT ('adult'), "totp_pending_secret" varchar, "totp_last_step" integer, "totp_enabled_at" datetime, CONSTRAINT "FK_a5a4e0571994849d6d4b8681089" FOREIGN KEY ("household_id") REFERENCES "households" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_users"("id", "created_at", "updated_at", "household_id", "display_name", "email", "password_hash", "totp_secret", "timezone", "theme", "server_role", "household_role", "kind") SELECT "id", "created_at", "updated_at", "household_id", "display_name", "email", "password_hash", "totp_secret", "timezone", "theme", "server_role", "household_role", "kind" FROM "users"`,
    );
    await queryRunner.query(`DROP TABLE "users"`);
    await queryRunner.query(`ALTER TABLE "temporary_users" RENAME TO "users"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_a5a4e0571994849d6d4b868108" ON "users" ("household_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_97672ac88f789774dd47f7c8be" ON "users" ("email") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_abaa9e068cdd390bc5210f7988"`);
    await queryRunner.query(`DROP INDEX "IDX_085d540d9f418cfbdc7bd55bb1"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_sessions" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "user_id" varchar NOT NULL, "token_hash" varchar(64) NOT NULL, "label" varchar(120), "last_seen_at" datetime NOT NULL, "expires_at" datetime NOT NULL, "revoked_at" datetime, "step_up_at" datetime, CONSTRAINT "FK_085d540d9f418cfbdc7bd55bb19" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_sessions"("id", "created_at", "updated_at", "user_id", "token_hash", "label", "last_seen_at", "expires_at", "revoked_at") SELECT "id", "created_at", "updated_at", "user_id", "token_hash", "label", "last_seen_at", "expires_at", "revoked_at" FROM "sessions"`,
    );
    await queryRunner.query(`DROP TABLE "sessions"`);
    await queryRunner.query(
      `ALTER TABLE "temporary_sessions" RENAME TO "sessions"`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_abaa9e068cdd390bc5210f7988" ON "sessions" ("token_hash") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_085d540d9f418cfbdc7bd55bb1" ON "sessions" ("user_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_ce2bfa62e2ffd702457bc39b7e"`);
    await queryRunner.query(`DROP INDEX "IDX_ccfdede657a422a4fb361cdefa"`);
    await queryRunner.query(`DROP INDEX "IDX_5ff5304a4a9f6281ed1f054b9f"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_auth_challenges" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "user_id" varchar NOT NULL, "kind" varchar CHECK( "kind" IN ('signIn','stepUp') ) NOT NULL, "token_hash" varchar(64), "session_id" varchar, "first_factor" varchar CHECK( "first_factor" IN ('password','email') ), "email_code_hash" varchar(64), "email_code_expires_at" datetime, "attempts" integer NOT NULL DEFAULT (0), "expires_at" datetime NOT NULL, "used_at" datetime, CONSTRAINT "FK_ce2bfa62e2ffd702457bc39b7eb" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_auth_challenges"("id", "created_at", "updated_at", "user_id", "kind", "token_hash", "session_id", "first_factor", "email_code_hash", "email_code_expires_at", "attempts", "expires_at", "used_at") SELECT "id", "created_at", "updated_at", "user_id", "kind", "token_hash", "session_id", "first_factor", "email_code_hash", "email_code_expires_at", "attempts", "expires_at", "used_at" FROM "auth_challenges"`,
    );
    await queryRunner.query(`DROP TABLE "auth_challenges"`);
    await queryRunner.query(
      `ALTER TABLE "temporary_auth_challenges" RENAME TO "auth_challenges"`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ce2bfa62e2ffd702457bc39b7e" ON "auth_challenges" ("user_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_ccfdede657a422a4fb361cdefa" ON "auth_challenges" ("token_hash") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_5ff5304a4a9f6281ed1f054b9f" ON "auth_challenges" ("session_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_fb82b2ac740ca095b617afad03"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_recovery_codes" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "user_id" varchar NOT NULL, "code_hash" varchar(64) NOT NULL, "used_at" datetime, CONSTRAINT "FK_fb82b2ac740ca095b617afad031" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_recovery_codes"("id", "created_at", "updated_at", "user_id", "code_hash", "used_at") SELECT "id", "created_at", "updated_at", "user_id", "code_hash", "used_at" FROM "recovery_codes"`,
    );
    await queryRunner.query(`DROP TABLE "recovery_codes"`);
    await queryRunner.query(
      `ALTER TABLE "temporary_recovery_codes" RENAME TO "recovery_codes"`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_fb82b2ac740ca095b617afad03" ON "recovery_codes" ("user_id") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_fb82b2ac740ca095b617afad03"`);
    await queryRunner.query(
      `ALTER TABLE "recovery_codes" RENAME TO "temporary_recovery_codes"`,
    );
    await queryRunner.query(
      `CREATE TABLE "recovery_codes" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "user_id" varchar NOT NULL, "code_hash" varchar(64) NOT NULL, "used_at" datetime)`,
    );
    await queryRunner.query(
      `INSERT INTO "recovery_codes"("id", "created_at", "updated_at", "user_id", "code_hash", "used_at") SELECT "id", "created_at", "updated_at", "user_id", "code_hash", "used_at" FROM "temporary_recovery_codes"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_recovery_codes"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_fb82b2ac740ca095b617afad03" ON "recovery_codes" ("user_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_5ff5304a4a9f6281ed1f054b9f"`);
    await queryRunner.query(`DROP INDEX "IDX_ccfdede657a422a4fb361cdefa"`);
    await queryRunner.query(`DROP INDEX "IDX_ce2bfa62e2ffd702457bc39b7e"`);
    await queryRunner.query(
      `ALTER TABLE "auth_challenges" RENAME TO "temporary_auth_challenges"`,
    );
    await queryRunner.query(
      `CREATE TABLE "auth_challenges" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "user_id" varchar NOT NULL, "kind" varchar CHECK( "kind" IN ('signIn','stepUp') ) NOT NULL, "token_hash" varchar(64), "session_id" varchar, "first_factor" varchar CHECK( "first_factor" IN ('password','email') ), "email_code_hash" varchar(64), "email_code_expires_at" datetime, "attempts" integer NOT NULL DEFAULT (0), "expires_at" datetime NOT NULL, "used_at" datetime)`,
    );
    await queryRunner.query(
      `INSERT INTO "auth_challenges"("id", "created_at", "updated_at", "user_id", "kind", "token_hash", "session_id", "first_factor", "email_code_hash", "email_code_expires_at", "attempts", "expires_at", "used_at") SELECT "id", "created_at", "updated_at", "user_id", "kind", "token_hash", "session_id", "first_factor", "email_code_hash", "email_code_expires_at", "attempts", "expires_at", "used_at" FROM "temporary_auth_challenges"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_auth_challenges"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_5ff5304a4a9f6281ed1f054b9f" ON "auth_challenges" ("session_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_ccfdede657a422a4fb361cdefa" ON "auth_challenges" ("token_hash") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ce2bfa62e2ffd702457bc39b7e" ON "auth_challenges" ("user_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_085d540d9f418cfbdc7bd55bb1"`);
    await queryRunner.query(`DROP INDEX "IDX_abaa9e068cdd390bc5210f7988"`);
    await queryRunner.query(
      `ALTER TABLE "sessions" RENAME TO "temporary_sessions"`,
    );
    await queryRunner.query(
      `CREATE TABLE "sessions" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "user_id" varchar NOT NULL, "token_hash" varchar(64) NOT NULL, "label" varchar(120), "last_seen_at" datetime NOT NULL, "expires_at" datetime NOT NULL, "revoked_at" datetime, CONSTRAINT "FK_085d540d9f418cfbdc7bd55bb19" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "sessions"("id", "created_at", "updated_at", "user_id", "token_hash", "label", "last_seen_at", "expires_at", "revoked_at") SELECT "id", "created_at", "updated_at", "user_id", "token_hash", "label", "last_seen_at", "expires_at", "revoked_at" FROM "temporary_sessions"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_sessions"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_085d540d9f418cfbdc7bd55bb1" ON "sessions" ("user_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_abaa9e068cdd390bc5210f7988" ON "sessions" ("token_hash") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_97672ac88f789774dd47f7c8be"`);
    await queryRunner.query(`DROP INDEX "IDX_a5a4e0571994849d6d4b868108"`);
    await queryRunner.query(`ALTER TABLE "users" RENAME TO "temporary_users"`);
    await queryRunner.query(
      `CREATE TABLE "users" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "display_name" varchar(120) NOT NULL, "email" varchar(254), "password_hash" varchar, "totp_secret" varchar, "timezone" varchar(64) NOT NULL DEFAULT ('UTC'), "theme" varchar CHECK( "theme" IN ('meadow','evening','shoreline') ) NOT NULL DEFAULT ('meadow'), "server_role" varchar CHECK( "server_role" IN ('admin') ), "household_role" varchar CHECK( "household_role" IN ('manager','member') ) NOT NULL DEFAULT ('member'), "kind" varchar CHECK( "kind" IN ('adult','child') ) NOT NULL DEFAULT ('adult'), CONSTRAINT "FK_a5a4e0571994849d6d4b8681089" FOREIGN KEY ("household_id") REFERENCES "households" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "users"("id", "created_at", "updated_at", "household_id", "display_name", "email", "password_hash", "totp_secret", "timezone", "theme", "server_role", "household_role", "kind") SELECT "id", "created_at", "updated_at", "household_id", "display_name", "email", "password_hash", "totp_secret", "timezone", "theme", "server_role", "household_role", "kind" FROM "temporary_users"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_users"`);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_97672ac88f789774dd47f7c8be" ON "users" ("email") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_a5a4e0571994849d6d4b868108" ON "users" ("household_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_fb82b2ac740ca095b617afad03"`);
    await queryRunner.query(`DROP TABLE "recovery_codes"`);
    await queryRunner.query(`DROP INDEX "IDX_5ff5304a4a9f6281ed1f054b9f"`);
    await queryRunner.query(`DROP INDEX "IDX_ccfdede657a422a4fb361cdefa"`);
    await queryRunner.query(`DROP INDEX "IDX_ce2bfa62e2ffd702457bc39b7e"`);
    await queryRunner.query(`DROP TABLE "auth_challenges"`);
  }
}
