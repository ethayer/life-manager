import type { MigrationInterface, QueryRunner } from 'typeorm';

export class EmailTokens1796599805779 implements MigrationInterface {
  name = 'EmailTokens1796599805779';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "email_tokens" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "user_id" varchar NOT NULL, "purpose" varchar CHECK( "purpose" IN ('signIn','passwordReset') ) NOT NULL, "token_hash" varchar(64) NOT NULL, "expires_at" datetime NOT NULL, "used_at" datetime)`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_018295f41628791c301bfe8b62" ON "email_tokens" ("user_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_8acb431edfc9f9d0e77741468e" ON "email_tokens" ("token_hash") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_018295f41628791c301bfe8b62"`);
    await queryRunner.query(`DROP INDEX "IDX_8acb431edfc9f9d0e77741468e"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_email_tokens" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "user_id" varchar NOT NULL, "purpose" varchar CHECK( "purpose" IN ('signIn','passwordReset') ) NOT NULL, "token_hash" varchar(64) NOT NULL, "expires_at" datetime NOT NULL, "used_at" datetime, CONSTRAINT "FK_018295f41628791c301bfe8b625" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_email_tokens"("id", "created_at", "updated_at", "user_id", "purpose", "token_hash", "expires_at", "used_at") SELECT "id", "created_at", "updated_at", "user_id", "purpose", "token_hash", "expires_at", "used_at" FROM "email_tokens"`,
    );
    await queryRunner.query(`DROP TABLE "email_tokens"`);
    await queryRunner.query(
      `ALTER TABLE "temporary_email_tokens" RENAME TO "email_tokens"`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_018295f41628791c301bfe8b62" ON "email_tokens" ("user_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_8acb431edfc9f9d0e77741468e" ON "email_tokens" ("token_hash") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_8acb431edfc9f9d0e77741468e"`);
    await queryRunner.query(`DROP INDEX "IDX_018295f41628791c301bfe8b62"`);
    await queryRunner.query(
      `ALTER TABLE "email_tokens" RENAME TO "temporary_email_tokens"`,
    );
    await queryRunner.query(
      `CREATE TABLE "email_tokens" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "user_id" varchar NOT NULL, "purpose" varchar CHECK( "purpose" IN ('signIn','passwordReset') ) NOT NULL, "token_hash" varchar(64) NOT NULL, "expires_at" datetime NOT NULL, "used_at" datetime)`,
    );
    await queryRunner.query(
      `INSERT INTO "email_tokens"("id", "created_at", "updated_at", "user_id", "purpose", "token_hash", "expires_at", "used_at") SELECT "id", "created_at", "updated_at", "user_id", "purpose", "token_hash", "expires_at", "used_at" FROM "temporary_email_tokens"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_email_tokens"`);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_8acb431edfc9f9d0e77741468e" ON "email_tokens" ("token_hash") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_018295f41628791c301bfe8b62" ON "email_tokens" ("user_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_8acb431edfc9f9d0e77741468e"`);
    await queryRunner.query(`DROP INDEX "IDX_018295f41628791c301bfe8b62"`);
    await queryRunner.query(`DROP TABLE "email_tokens"`);
  }
}
