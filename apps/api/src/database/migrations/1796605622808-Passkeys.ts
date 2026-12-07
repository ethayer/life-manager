import type { MigrationInterface, QueryRunner } from 'typeorm';

export class Passkeys1796605622808 implements MigrationInterface {
  name = 'Passkeys1796605622808';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_5ff5304a4a9f6281ed1f054b9f"`);
    await queryRunner.query(`DROP INDEX "IDX_ccfdede657a422a4fb361cdefa"`);
    await queryRunner.query(`DROP INDEX "IDX_ce2bfa62e2ffd702457bc39b7e"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_auth_challenges" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "user_id" varchar NOT NULL, "kind" varchar CHECK( "kind" IN ('signIn','stepUp') ) NOT NULL, "token_hash" varchar(64), "session_id" varchar, "first_factor" varchar CHECK( "first_factor" IN ('password','email') ), "email_code_hash" varchar(64), "email_code_expires_at" datetime, "attempts" integer NOT NULL DEFAULT (0), "expires_at" datetime NOT NULL, "used_at" datetime, "webauthn_challenge" varchar(128), CONSTRAINT "FK_ce2bfa62e2ffd702457bc39b7eb" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_auth_challenges"("id", "created_at", "updated_at", "user_id", "kind", "token_hash", "session_id", "first_factor", "email_code_hash", "email_code_expires_at", "attempts", "expires_at", "used_at") SELECT "id", "created_at", "updated_at", "user_id", "kind", "token_hash", "session_id", "first_factor", "email_code_hash", "email_code_expires_at", "attempts", "expires_at", "used_at" FROM "auth_challenges"`,
    );
    await queryRunner.query(`DROP TABLE "auth_challenges"`);
    await queryRunner.query(
      `ALTER TABLE "temporary_auth_challenges" RENAME TO "auth_challenges"`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_5ff5304a4a9f6281ed1f054b9f" ON "auth_challenges" ("session_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_ccfdede657a422a4fb361cdefa" ON "auth_challenges" ("token_hash") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ce2bfa62e2ffd702457bc39b7e" ON "auth_challenges" ("user_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_81b80835fab9dcadaebc6d168a"`);
    await queryRunner.query(`DROP INDEX "IDX_02227b9a8a34a808e3e23800b0"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_passkeys" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "user_id" varchar NOT NULL, "credential_id" varchar NOT NULL, "public_key" text NOT NULL, "counter" integer NOT NULL DEFAULT (0), "label" varchar(120), "last_used_at" datetime, "transports" text, "backed_up" boolean NOT NULL DEFAULT (0), CONSTRAINT "FK_02227b9a8a34a808e3e23800b00" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_passkeys"("id", "created_at", "updated_at", "user_id", "credential_id", "public_key", "counter", "label", "last_used_at") SELECT "id", "created_at", "updated_at", "user_id", "credential_id", "public_key", "counter", "label", "last_used_at" FROM "passkeys"`,
    );
    await queryRunner.query(`DROP TABLE "passkeys"`);
    await queryRunner.query(
      `ALTER TABLE "temporary_passkeys" RENAME TO "passkeys"`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_81b80835fab9dcadaebc6d168a" ON "passkeys" ("credential_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_02227b9a8a34a808e3e23800b0" ON "passkeys" ("user_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_5ff5304a4a9f6281ed1f054b9f"`);
    await queryRunner.query(`DROP INDEX "IDX_ccfdede657a422a4fb361cdefa"`);
    await queryRunner.query(`DROP INDEX "IDX_ce2bfa62e2ffd702457bc39b7e"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_auth_challenges" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "user_id" varchar NOT NULL, "kind" varchar CHECK( "kind" IN ('signIn','stepUp') ) NOT NULL, "token_hash" varchar(64), "session_id" varchar, "first_factor" varchar CHECK( "first_factor" IN ('password','email') ), "email_code_hash" varchar(64), "email_code_expires_at" datetime, "attempts" integer NOT NULL DEFAULT (0), "expires_at" datetime NOT NULL, "used_at" datetime, "webauthn_challenge" varchar(128))`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_auth_challenges"("id", "created_at", "updated_at", "user_id", "kind", "token_hash", "session_id", "first_factor", "email_code_hash", "email_code_expires_at", "attempts", "expires_at", "used_at", "webauthn_challenge") SELECT "id", "created_at", "updated_at", "user_id", "kind", "token_hash", "session_id", "first_factor", "email_code_hash", "email_code_expires_at", "attempts", "expires_at", "used_at", "webauthn_challenge" FROM "auth_challenges"`,
    );
    await queryRunner.query(`DROP TABLE "auth_challenges"`);
    await queryRunner.query(
      `ALTER TABLE "temporary_auth_challenges" RENAME TO "auth_challenges"`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_5ff5304a4a9f6281ed1f054b9f" ON "auth_challenges" ("session_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_ccfdede657a422a4fb361cdefa" ON "auth_challenges" ("token_hash") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ce2bfa62e2ffd702457bc39b7e" ON "auth_challenges" ("user_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_5ff5304a4a9f6281ed1f054b9f"`);
    await queryRunner.query(`DROP INDEX "IDX_ccfdede657a422a4fb361cdefa"`);
    await queryRunner.query(`DROP INDEX "IDX_ce2bfa62e2ffd702457bc39b7e"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_auth_challenges" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "user_id" varchar, "kind" varchar CHECK( "kind" IN ('signIn','stepUp','passkeySignIn','passkeyRegister') ) NOT NULL, "token_hash" varchar(64), "session_id" varchar, "first_factor" varchar CHECK( "first_factor" IN ('password','email') ), "email_code_hash" varchar(64), "email_code_expires_at" datetime, "attempts" integer NOT NULL DEFAULT (0), "expires_at" datetime NOT NULL, "used_at" datetime, "webauthn_challenge" varchar(128))`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_auth_challenges"("id", "created_at", "updated_at", "user_id", "kind", "token_hash", "session_id", "first_factor", "email_code_hash", "email_code_expires_at", "attempts", "expires_at", "used_at", "webauthn_challenge") SELECT "id", "created_at", "updated_at", "user_id", "kind", "token_hash", "session_id", "first_factor", "email_code_hash", "email_code_expires_at", "attempts", "expires_at", "used_at", "webauthn_challenge" FROM "auth_challenges"`,
    );
    await queryRunner.query(`DROP TABLE "auth_challenges"`);
    await queryRunner.query(
      `ALTER TABLE "temporary_auth_challenges" RENAME TO "auth_challenges"`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_5ff5304a4a9f6281ed1f054b9f" ON "auth_challenges" ("session_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_ccfdede657a422a4fb361cdefa" ON "auth_challenges" ("token_hash") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ce2bfa62e2ffd702457bc39b7e" ON "auth_challenges" ("user_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_5ff5304a4a9f6281ed1f054b9f"`);
    await queryRunner.query(`DROP INDEX "IDX_ccfdede657a422a4fb361cdefa"`);
    await queryRunner.query(`DROP INDEX "IDX_ce2bfa62e2ffd702457bc39b7e"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_auth_challenges" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "user_id" varchar, "kind" varchar CHECK( "kind" IN ('signIn','stepUp','passkeySignIn','passkeyRegister') ) NOT NULL, "token_hash" varchar(64), "session_id" varchar, "first_factor" varchar CHECK( "first_factor" IN ('password','email') ), "email_code_hash" varchar(64), "email_code_expires_at" datetime, "attempts" integer NOT NULL DEFAULT (0), "expires_at" datetime NOT NULL, "used_at" datetime, "webauthn_challenge" varchar(128), CONSTRAINT "FK_ce2bfa62e2ffd702457bc39b7eb" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_auth_challenges"("id", "created_at", "updated_at", "user_id", "kind", "token_hash", "session_id", "first_factor", "email_code_hash", "email_code_expires_at", "attempts", "expires_at", "used_at", "webauthn_challenge") SELECT "id", "created_at", "updated_at", "user_id", "kind", "token_hash", "session_id", "first_factor", "email_code_hash", "email_code_expires_at", "attempts", "expires_at", "used_at", "webauthn_challenge" FROM "auth_challenges"`,
    );
    await queryRunner.query(`DROP TABLE "auth_challenges"`);
    await queryRunner.query(
      `ALTER TABLE "temporary_auth_challenges" RENAME TO "auth_challenges"`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_5ff5304a4a9f6281ed1f054b9f" ON "auth_challenges" ("session_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_ccfdede657a422a4fb361cdefa" ON "auth_challenges" ("token_hash") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ce2bfa62e2ffd702457bc39b7e" ON "auth_challenges" ("user_id") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_ce2bfa62e2ffd702457bc39b7e"`);
    await queryRunner.query(`DROP INDEX "IDX_ccfdede657a422a4fb361cdefa"`);
    await queryRunner.query(`DROP INDEX "IDX_5ff5304a4a9f6281ed1f054b9f"`);
    await queryRunner.query(
      `ALTER TABLE "auth_challenges" RENAME TO "temporary_auth_challenges"`,
    );
    await queryRunner.query(
      `CREATE TABLE "auth_challenges" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "user_id" varchar, "kind" varchar CHECK( "kind" IN ('signIn','stepUp','passkeySignIn','passkeyRegister') ) NOT NULL, "token_hash" varchar(64), "session_id" varchar, "first_factor" varchar CHECK( "first_factor" IN ('password','email') ), "email_code_hash" varchar(64), "email_code_expires_at" datetime, "attempts" integer NOT NULL DEFAULT (0), "expires_at" datetime NOT NULL, "used_at" datetime, "webauthn_challenge" varchar(128))`,
    );
    await queryRunner.query(
      `INSERT INTO "auth_challenges"("id", "created_at", "updated_at", "user_id", "kind", "token_hash", "session_id", "first_factor", "email_code_hash", "email_code_expires_at", "attempts", "expires_at", "used_at", "webauthn_challenge") SELECT "id", "created_at", "updated_at", "user_id", "kind", "token_hash", "session_id", "first_factor", "email_code_hash", "email_code_expires_at", "attempts", "expires_at", "used_at", "webauthn_challenge" FROM "temporary_auth_challenges"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_auth_challenges"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_ce2bfa62e2ffd702457bc39b7e" ON "auth_challenges" ("user_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_ccfdede657a422a4fb361cdefa" ON "auth_challenges" ("token_hash") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_5ff5304a4a9f6281ed1f054b9f" ON "auth_challenges" ("session_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_ce2bfa62e2ffd702457bc39b7e"`);
    await queryRunner.query(`DROP INDEX "IDX_ccfdede657a422a4fb361cdefa"`);
    await queryRunner.query(`DROP INDEX "IDX_5ff5304a4a9f6281ed1f054b9f"`);
    await queryRunner.query(
      `ALTER TABLE "auth_challenges" RENAME TO "temporary_auth_challenges"`,
    );
    await queryRunner.query(
      `CREATE TABLE "auth_challenges" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "user_id" varchar NOT NULL, "kind" varchar CHECK( "kind" IN ('signIn','stepUp') ) NOT NULL, "token_hash" varchar(64), "session_id" varchar, "first_factor" varchar CHECK( "first_factor" IN ('password','email') ), "email_code_hash" varchar(64), "email_code_expires_at" datetime, "attempts" integer NOT NULL DEFAULT (0), "expires_at" datetime NOT NULL, "used_at" datetime, "webauthn_challenge" varchar(128))`,
    );
    await queryRunner.query(
      `INSERT INTO "auth_challenges"("id", "created_at", "updated_at", "user_id", "kind", "token_hash", "session_id", "first_factor", "email_code_hash", "email_code_expires_at", "attempts", "expires_at", "used_at", "webauthn_challenge") SELECT "id", "created_at", "updated_at", "user_id", "kind", "token_hash", "session_id", "first_factor", "email_code_hash", "email_code_expires_at", "attempts", "expires_at", "used_at", "webauthn_challenge" FROM "temporary_auth_challenges"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_auth_challenges"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_ce2bfa62e2ffd702457bc39b7e" ON "auth_challenges" ("user_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_ccfdede657a422a4fb361cdefa" ON "auth_challenges" ("token_hash") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_5ff5304a4a9f6281ed1f054b9f" ON "auth_challenges" ("session_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_ce2bfa62e2ffd702457bc39b7e"`);
    await queryRunner.query(`DROP INDEX "IDX_ccfdede657a422a4fb361cdefa"`);
    await queryRunner.query(`DROP INDEX "IDX_5ff5304a4a9f6281ed1f054b9f"`);
    await queryRunner.query(
      `ALTER TABLE "auth_challenges" RENAME TO "temporary_auth_challenges"`,
    );
    await queryRunner.query(
      `CREATE TABLE "auth_challenges" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "user_id" varchar NOT NULL, "kind" varchar CHECK( "kind" IN ('signIn','stepUp') ) NOT NULL, "token_hash" varchar(64), "session_id" varchar, "first_factor" varchar CHECK( "first_factor" IN ('password','email') ), "email_code_hash" varchar(64), "email_code_expires_at" datetime, "attempts" integer NOT NULL DEFAULT (0), "expires_at" datetime NOT NULL, "used_at" datetime, "webauthn_challenge" varchar(128), CONSTRAINT "FK_ce2bfa62e2ffd702457bc39b7eb" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "auth_challenges"("id", "created_at", "updated_at", "user_id", "kind", "token_hash", "session_id", "first_factor", "email_code_hash", "email_code_expires_at", "attempts", "expires_at", "used_at", "webauthn_challenge") SELECT "id", "created_at", "updated_at", "user_id", "kind", "token_hash", "session_id", "first_factor", "email_code_hash", "email_code_expires_at", "attempts", "expires_at", "used_at", "webauthn_challenge" FROM "temporary_auth_challenges"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_auth_challenges"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_ce2bfa62e2ffd702457bc39b7e" ON "auth_challenges" ("user_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_ccfdede657a422a4fb361cdefa" ON "auth_challenges" ("token_hash") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_5ff5304a4a9f6281ed1f054b9f" ON "auth_challenges" ("session_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_02227b9a8a34a808e3e23800b0"`);
    await queryRunner.query(`DROP INDEX "IDX_81b80835fab9dcadaebc6d168a"`);
    await queryRunner.query(
      `ALTER TABLE "passkeys" RENAME TO "temporary_passkeys"`,
    );
    await queryRunner.query(
      `CREATE TABLE "passkeys" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "user_id" varchar NOT NULL, "credential_id" varchar NOT NULL, "public_key" text NOT NULL, "counter" integer NOT NULL DEFAULT (0), "label" varchar(120), "last_used_at" datetime, CONSTRAINT "FK_02227b9a8a34a808e3e23800b00" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "passkeys"("id", "created_at", "updated_at", "user_id", "credential_id", "public_key", "counter", "label", "last_used_at") SELECT "id", "created_at", "updated_at", "user_id", "credential_id", "public_key", "counter", "label", "last_used_at" FROM "temporary_passkeys"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_passkeys"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_02227b9a8a34a808e3e23800b0" ON "passkeys" ("user_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_81b80835fab9dcadaebc6d168a" ON "passkeys" ("credential_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_ce2bfa62e2ffd702457bc39b7e"`);
    await queryRunner.query(`DROP INDEX "IDX_ccfdede657a422a4fb361cdefa"`);
    await queryRunner.query(`DROP INDEX "IDX_5ff5304a4a9f6281ed1f054b9f"`);
    await queryRunner.query(
      `ALTER TABLE "auth_challenges" RENAME TO "temporary_auth_challenges"`,
    );
    await queryRunner.query(
      `CREATE TABLE "auth_challenges" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "user_id" varchar NOT NULL, "kind" varchar CHECK( "kind" IN ('signIn','stepUp') ) NOT NULL, "token_hash" varchar(64), "session_id" varchar, "first_factor" varchar CHECK( "first_factor" IN ('password','email') ), "email_code_hash" varchar(64), "email_code_expires_at" datetime, "attempts" integer NOT NULL DEFAULT (0), "expires_at" datetime NOT NULL, "used_at" datetime, CONSTRAINT "FK_ce2bfa62e2ffd702457bc39b7eb" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "auth_challenges"("id", "created_at", "updated_at", "user_id", "kind", "token_hash", "session_id", "first_factor", "email_code_hash", "email_code_expires_at", "attempts", "expires_at", "used_at") SELECT "id", "created_at", "updated_at", "user_id", "kind", "token_hash", "session_id", "first_factor", "email_code_hash", "email_code_expires_at", "attempts", "expires_at", "used_at" FROM "temporary_auth_challenges"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_auth_challenges"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_ce2bfa62e2ffd702457bc39b7e" ON "auth_challenges" ("user_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_ccfdede657a422a4fb361cdefa" ON "auth_challenges" ("token_hash") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_5ff5304a4a9f6281ed1f054b9f" ON "auth_challenges" ("session_id") `,
    );
  }
}
