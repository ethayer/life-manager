import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Admins viewing the app as someone (read-only), and an audit log of it. */
export class ViewAs1796860000000 implements MigrationInterface {
  name = 'ViewAs1796860000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "sessions" ADD COLUMN "viewing_as_user_id" varchar`,
    );
    await queryRunner.query(
      `ALTER TABLE "sessions" ADD COLUMN "viewing_started_at" datetime`,
    );
    await queryRunner.query(
      `CREATE TABLE "audit_events" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "actor_user_id" varchar NOT NULL, "subject_user_id" varchar, "action" varchar(40) NOT NULL, "detail" varchar(200))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_audit_events_actor" ON "audit_events" ("actor_user_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_audit_events_subject" ON "audit_events" ("subject_user_id") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "audit_events"`);
    await queryRunner.query(
      `ALTER TABLE "sessions" DROP COLUMN "viewing_started_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "sessions" DROP COLUMN "viewing_as_user_id"`,
    );
  }
}
