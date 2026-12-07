import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SyncChanges1796607812659 implements MigrationInterface {
  name = 'SyncChanges1796607812659';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "changes" ("seq" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "household_id" varchar NOT NULL, "entity" varchar(32) NOT NULL, "entity_id" varchar NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_b4786d4e8b84c7b1622bd0db7e" ON "changes" ("household_id", "seq") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_b4786d4e8b84c7b1622bd0db7e"`);
    await queryRunner.query(`DROP TABLE "changes"`);
  }
}
