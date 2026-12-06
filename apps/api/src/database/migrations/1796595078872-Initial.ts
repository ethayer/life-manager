import type { MigrationInterface, QueryRunner } from 'typeorm';

export class Initial1796595078872 implements MigrationInterface {
  name = 'Initial1796595078872';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "households" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "name" varchar(120) NOT NULL)`,
    );
    await queryRunner.query(
      `CREATE TABLE "users" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "display_name" varchar(120) NOT NULL, "email" varchar(254), "password_hash" varchar, "role" varchar CHECK( "role" IN ('adult','child') ) NOT NULL DEFAULT ('adult'), "totp_secret" varchar, "timezone" varchar(64) NOT NULL DEFAULT ('UTC'), "theme" varchar CHECK( "theme" IN ('meadow','evening','shoreline') ) NOT NULL DEFAULT ('meadow'))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_a5a4e0571994849d6d4b868108" ON "users" ("household_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_97672ac88f789774dd47f7c8be" ON "users" ("email") `,
    );
    await queryRunner.query(
      `CREATE TABLE "affirmations" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "version" integer NOT NULL DEFAULT (1), "owner_user_id" varchar, "deleted_at" datetime, "cold_stored_at" datetime, "bucket" varchar CHECK( "bucket" IN ('greeting','encouragement','rest','celebration','reminder') ) NOT NULL, "text" varchar(300) NOT NULL, "times_of_day" text NOT NULL DEFAULT ('[]'), "seasons" text NOT NULL DEFAULT ('[]'), "enabled" boolean NOT NULL DEFAULT (1))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_93aef228d982a87e084d43a6fb" ON "affirmations" ("household_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ed89ca1991d90d0c3411303d48" ON "affirmations" ("owner_user_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_56ac199f0cc7cd43a3800b7ca1" ON "affirmations" ("household_id", "bucket") `,
    );
    await queryRunner.query(
      `CREATE TABLE "categories" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "version" integer NOT NULL DEFAULT (1), "owner_user_id" varchar, "deleted_at" datetime, "cold_stored_at" datetime, "name" varchar(80) NOT NULL, "icon" varchar(64) NOT NULL, "color" varchar(9) NOT NULL, "sort_order" integer NOT NULL DEFAULT (0))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_e81097d72953140f474bbc894e" ON "categories" ("household_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_796a3b7837b37e19a06c964b7e" ON "categories" ("owner_user_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "goals" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "version" integer NOT NULL DEFAULT (1), "owner_user_id" varchar, "deleted_at" datetime, "cold_stored_at" datetime, "category_id" varchar NOT NULL, "title" varchar(200) NOT NULL, "why" text, "notes" text, "status" varchar CHECK( "status" IN ('active','onHold','achieved') ) NOT NULL DEFAULT ('active'), "hold_until" datetime, "sort_order" integer NOT NULL DEFAULT (0))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_527710c585cb69a5e4cfa610c0" ON "goals" ("household_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_cade81b39b797e5ef39d200c5f" ON "goals" ("owner_user_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_dc822f74ea0fd833028eff0704" ON "goals" ("category_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "sub_tasks" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "version" integer NOT NULL DEFAULT (1), "task_id" varchar NOT NULL, "title" varchar(300) NOT NULL, "done" boolean NOT NULL DEFAULT (0), "sort_order" integer NOT NULL DEFAULT (0))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_a8e9bc8f8d678535484e7655ac" ON "sub_tasks" ("household_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_be4002db4cc6e2d20577f48ddf" ON "sub_tasks" ("task_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "tags" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "version" integer NOT NULL DEFAULT (1), "owner_user_id" varchar, "deleted_at" datetime, "cold_stored_at" datetime, "name" varchar(60) NOT NULL, "color" varchar(9))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_b5c1804e84d748d95bb121a5da" ON "tags" ("household_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_63f7085177cbab5d8be95d66c3" ON "tags" ("owner_user_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "task_tags" ("task_id" varchar NOT NULL, "tag_id" varchar NOT NULL, PRIMARY KEY ("task_id", "tag_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_f883135d033e1541f6a81972e7" ON "task_tags" ("tag_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "tasks" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "version" integer NOT NULL DEFAULT (1), "owner_user_id" varchar, "deleted_at" datetime, "cold_stored_at" datetime, "assignee_user_id" varchar, "category_id" varchar NOT NULL, "goal_id" varchar, "title" varchar(300) NOT NULL, "notes" text, "priority" varchar CHECK( "priority" IN ('high','medium','low') ) NOT NULL DEFAULT ('medium'), "due_date" date, "due_time" varchar(5), "status" varchar CHECK( "status" IN ('open','done','onHold') ) NOT NULL DEFAULT ('open'), "hold_until" datetime, "repeat_mode" varchar CHECK( "repeat_mode" IN ('none','schedule','interval') ) NOT NULL DEFAULT ('none'), "repeat_rule" varchar(500), "repeat_every" integer, "repeat_unit" varchar CHECK( "repeat_unit" IN ('day','week','month','year') ), "completed_at" datetime, "sort_order" integer NOT NULL DEFAULT (0))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_e0470a4ecf67fff60d1c22feef" ON "tasks" ("household_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_055dfbbfb9d8203956e24df5bd" ON "tasks" ("owner_user_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_9dce028e1d9addcde15b83a8bf" ON "tasks" ("assignee_user_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_d94d89c9ec19bc4470e3368c90" ON "tasks" ("category_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_19d3a3ec0d45f4cf9ad8935fdf" ON "tasks" ("goal_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_d67e0d56d374ba24194bebbab8" ON "tasks" ("household_id", "status", "due_date") `,
    );
    await queryRunner.query(
      `CREATE TABLE "attachments" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "version" integer NOT NULL DEFAULT (1), "task_id" varchar NOT NULL, "uploaded_by_user_id" varchar, "file_name" varchar(255) NOT NULL, "mime_type" varchar(127) NOT NULL, "size_bytes" integer NOT NULL, "storage_key" varchar(255) NOT NULL, "sha256" varchar(64) NOT NULL, "deleted_at" datetime)`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_80a01e02eb18aa620c3aab52ba" ON "attachments" ("household_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_e62fd181b97caa6b150b09220b" ON "attachments" ("task_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_0cd963ea6ef91dda206194e0dd" ON "attachments" ("uploaded_by_user_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_ec3648b85f6af7eafe865a3257" ON "attachments" ("storage_key") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_095b88cafed90475ab48c0f5ef" ON "attachments" ("sha256") `,
    );
    await queryRunner.query(
      `CREATE TABLE "messages" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "version" integer NOT NULL DEFAULT (1), "task_id" varchar NOT NULL, "author_user_id" varchar, "body" text NOT NULL, "edited_at" datetime, "deleted_at" datetime)`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_3c06085898631438b3bc9f48ab" ON "messages" ("household_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_9ff5ade37f97e224f67596ab6e" ON "messages" ("author_user_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_d8bdf28149482e6807cee903d9" ON "messages" ("task_id", "created_at") `,
    );
    await queryRunner.query(
      `CREATE TABLE "completions" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "version" integer NOT NULL DEFAULT (1), "task_id" varchar NOT NULL, "completed_by_user_id" varchar, "completed_at" datetime NOT NULL, "due_date_was" date, "checked_by_user_id" varchar)`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_afeffc0883f1ad1e2a9491ab97" ON "completions" ("household_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_c2725f2a97f0591e162a8a9d59" ON "completions" ("completed_by_user_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_b62dd08582de8728aefbd215f9" ON "completions" ("checked_by_user_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_f787bb0ddb0027646101c8e22b" ON "completions" ("task_id", "completed_at") `,
    );
    await queryRunner.query(
      `CREATE TABLE "day_placements" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "version" integer NOT NULL DEFAULT (1), "user_id" varchar NOT NULL, "task_id" varchar NOT NULL, "date" date NOT NULL, "position" integer NOT NULL, "list_size" integer NOT NULL)`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_6e8bfa2fa4f9ab5b293b775c88" ON "day_placements" ("household_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_12c2ec1be1f5a8e321c0402282" ON "day_placements" ("task_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_fbdfb8aa0108ba3f6e1a1ab200" ON "day_placements" ("user_id", "date") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_c46375ac2fce9f4fd6c6e85d79" ON "day_placements" ("user_id", "task_id", "date") `,
    );
    await queryRunner.query(
      `CREATE TABLE "task_requests" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "version" integer NOT NULL DEFAULT (1), "task_id" varchar NOT NULL, "from_user_id" varchar NOT NULL, "to_user_id" varchar NOT NULL, "status" varchar CHECK( "status" IN ('asked','accepted','declined','withdrawn') ) NOT NULL DEFAULT ('asked'), "message" text, "reply_message" text, "responded_at" datetime)`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_1496739d0b0be2df515f83b259" ON "task_requests" ("household_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_974078c6331d54b72bd716c62d" ON "task_requests" ("task_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_2e2d0005759d8e519f0466bf83" ON "task_requests" ("from_user_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_4aa97d0cdad7f77cf37afbeac3" ON "task_requests" ("to_user_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "passkeys" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "user_id" varchar NOT NULL, "credential_id" varchar NOT NULL, "public_key" text NOT NULL, "counter" integer NOT NULL DEFAULT (0), "label" varchar(120), "last_used_at" datetime)`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_02227b9a8a34a808e3e23800b0" ON "passkeys" ("user_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_81b80835fab9dcadaebc6d168a" ON "passkeys" ("credential_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_a5a4e0571994849d6d4b868108"`);
    await queryRunner.query(`DROP INDEX "IDX_97672ac88f789774dd47f7c8be"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_users" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "display_name" varchar(120) NOT NULL, "email" varchar(254), "password_hash" varchar, "role" varchar CHECK( "role" IN ('adult','child') ) NOT NULL DEFAULT ('adult'), "totp_secret" varchar, "timezone" varchar(64) NOT NULL DEFAULT ('UTC'), "theme" varchar CHECK( "theme" IN ('meadow','evening','shoreline') ) NOT NULL DEFAULT ('meadow'), CONSTRAINT "FK_a5a4e0571994849d6d4b8681089" FOREIGN KEY ("household_id") REFERENCES "households" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_users"("id", "created_at", "updated_at", "household_id", "display_name", "email", "password_hash", "role", "totp_secret", "timezone", "theme") SELECT "id", "created_at", "updated_at", "household_id", "display_name", "email", "password_hash", "role", "totp_secret", "timezone", "theme" FROM "users"`,
    );
    await queryRunner.query(`DROP TABLE "users"`);
    await queryRunner.query(`ALTER TABLE "temporary_users" RENAME TO "users"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_a5a4e0571994849d6d4b868108" ON "users" ("household_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_97672ac88f789774dd47f7c8be" ON "users" ("email") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_93aef228d982a87e084d43a6fb"`);
    await queryRunner.query(`DROP INDEX "IDX_ed89ca1991d90d0c3411303d48"`);
    await queryRunner.query(`DROP INDEX "IDX_56ac199f0cc7cd43a3800b7ca1"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_affirmations" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "version" integer NOT NULL DEFAULT (1), "owner_user_id" varchar, "deleted_at" datetime, "cold_stored_at" datetime, "bucket" varchar CHECK( "bucket" IN ('greeting','encouragement','rest','celebration','reminder') ) NOT NULL, "text" varchar(300) NOT NULL, "times_of_day" text NOT NULL DEFAULT ('[]'), "seasons" text NOT NULL DEFAULT ('[]'), "enabled" boolean NOT NULL DEFAULT (1), CONSTRAINT "FK_93aef228d982a87e084d43a6fbc" FOREIGN KEY ("household_id") REFERENCES "households" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_ed89ca1991d90d0c3411303d483" FOREIGN KEY ("owner_user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_affirmations"("id", "created_at", "updated_at", "household_id", "version", "owner_user_id", "deleted_at", "cold_stored_at", "bucket", "text", "times_of_day", "seasons", "enabled") SELECT "id", "created_at", "updated_at", "household_id", "version", "owner_user_id", "deleted_at", "cold_stored_at", "bucket", "text", "times_of_day", "seasons", "enabled" FROM "affirmations"`,
    );
    await queryRunner.query(`DROP TABLE "affirmations"`);
    await queryRunner.query(
      `ALTER TABLE "temporary_affirmations" RENAME TO "affirmations"`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_93aef228d982a87e084d43a6fb" ON "affirmations" ("household_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ed89ca1991d90d0c3411303d48" ON "affirmations" ("owner_user_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_56ac199f0cc7cd43a3800b7ca1" ON "affirmations" ("household_id", "bucket") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_e81097d72953140f474bbc894e"`);
    await queryRunner.query(`DROP INDEX "IDX_796a3b7837b37e19a06c964b7e"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_categories" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "version" integer NOT NULL DEFAULT (1), "owner_user_id" varchar, "deleted_at" datetime, "cold_stored_at" datetime, "name" varchar(80) NOT NULL, "icon" varchar(64) NOT NULL, "color" varchar(9) NOT NULL, "sort_order" integer NOT NULL DEFAULT (0), CONSTRAINT "FK_e81097d72953140f474bbc894e5" FOREIGN KEY ("household_id") REFERENCES "households" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_796a3b7837b37e19a06c964b7eb" FOREIGN KEY ("owner_user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_categories"("id", "created_at", "updated_at", "household_id", "version", "owner_user_id", "deleted_at", "cold_stored_at", "name", "icon", "color", "sort_order") SELECT "id", "created_at", "updated_at", "household_id", "version", "owner_user_id", "deleted_at", "cold_stored_at", "name", "icon", "color", "sort_order" FROM "categories"`,
    );
    await queryRunner.query(`DROP TABLE "categories"`);
    await queryRunner.query(
      `ALTER TABLE "temporary_categories" RENAME TO "categories"`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_e81097d72953140f474bbc894e" ON "categories" ("household_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_796a3b7837b37e19a06c964b7e" ON "categories" ("owner_user_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_527710c585cb69a5e4cfa610c0"`);
    await queryRunner.query(`DROP INDEX "IDX_cade81b39b797e5ef39d200c5f"`);
    await queryRunner.query(`DROP INDEX "IDX_dc822f74ea0fd833028eff0704"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_goals" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "version" integer NOT NULL DEFAULT (1), "owner_user_id" varchar, "deleted_at" datetime, "cold_stored_at" datetime, "category_id" varchar NOT NULL, "title" varchar(200) NOT NULL, "why" text, "notes" text, "status" varchar CHECK( "status" IN ('active','onHold','achieved') ) NOT NULL DEFAULT ('active'), "hold_until" datetime, "sort_order" integer NOT NULL DEFAULT (0), CONSTRAINT "FK_527710c585cb69a5e4cfa610c04" FOREIGN KEY ("household_id") REFERENCES "households" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_cade81b39b797e5ef39d200c5fa" FOREIGN KEY ("owner_user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_dc822f74ea0fd833028eff07048" FOREIGN KEY ("category_id") REFERENCES "categories" ("id") ON DELETE RESTRICT ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_goals"("id", "created_at", "updated_at", "household_id", "version", "owner_user_id", "deleted_at", "cold_stored_at", "category_id", "title", "why", "notes", "status", "hold_until", "sort_order") SELECT "id", "created_at", "updated_at", "household_id", "version", "owner_user_id", "deleted_at", "cold_stored_at", "category_id", "title", "why", "notes", "status", "hold_until", "sort_order" FROM "goals"`,
    );
    await queryRunner.query(`DROP TABLE "goals"`);
    await queryRunner.query(`ALTER TABLE "temporary_goals" RENAME TO "goals"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_527710c585cb69a5e4cfa610c0" ON "goals" ("household_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_cade81b39b797e5ef39d200c5f" ON "goals" ("owner_user_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_dc822f74ea0fd833028eff0704" ON "goals" ("category_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_a8e9bc8f8d678535484e7655ac"`);
    await queryRunner.query(`DROP INDEX "IDX_be4002db4cc6e2d20577f48ddf"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_sub_tasks" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "version" integer NOT NULL DEFAULT (1), "task_id" varchar NOT NULL, "title" varchar(300) NOT NULL, "done" boolean NOT NULL DEFAULT (0), "sort_order" integer NOT NULL DEFAULT (0), CONSTRAINT "FK_a8e9bc8f8d678535484e7655ac4" FOREIGN KEY ("household_id") REFERENCES "households" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_be4002db4cc6e2d20577f48ddf3" FOREIGN KEY ("task_id") REFERENCES "tasks" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_sub_tasks"("id", "created_at", "updated_at", "household_id", "version", "task_id", "title", "done", "sort_order") SELECT "id", "created_at", "updated_at", "household_id", "version", "task_id", "title", "done", "sort_order" FROM "sub_tasks"`,
    );
    await queryRunner.query(`DROP TABLE "sub_tasks"`);
    await queryRunner.query(
      `ALTER TABLE "temporary_sub_tasks" RENAME TO "sub_tasks"`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_a8e9bc8f8d678535484e7655ac" ON "sub_tasks" ("household_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_be4002db4cc6e2d20577f48ddf" ON "sub_tasks" ("task_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_b5c1804e84d748d95bb121a5da"`);
    await queryRunner.query(`DROP INDEX "IDX_63f7085177cbab5d8be95d66c3"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_tags" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "version" integer NOT NULL DEFAULT (1), "owner_user_id" varchar, "deleted_at" datetime, "cold_stored_at" datetime, "name" varchar(60) NOT NULL, "color" varchar(9), CONSTRAINT "FK_b5c1804e84d748d95bb121a5da0" FOREIGN KEY ("household_id") REFERENCES "households" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_63f7085177cbab5d8be95d66c37" FOREIGN KEY ("owner_user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_tags"("id", "created_at", "updated_at", "household_id", "version", "owner_user_id", "deleted_at", "cold_stored_at", "name", "color") SELECT "id", "created_at", "updated_at", "household_id", "version", "owner_user_id", "deleted_at", "cold_stored_at", "name", "color" FROM "tags"`,
    );
    await queryRunner.query(`DROP TABLE "tags"`);
    await queryRunner.query(`ALTER TABLE "temporary_tags" RENAME TO "tags"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_b5c1804e84d748d95bb121a5da" ON "tags" ("household_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_63f7085177cbab5d8be95d66c3" ON "tags" ("owner_user_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_f883135d033e1541f6a81972e7"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_task_tags" ("task_id" varchar NOT NULL, "tag_id" varchar NOT NULL, CONSTRAINT "FK_70515bc464901781ac60b82a1ea" FOREIGN KEY ("task_id") REFERENCES "tasks" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_f883135d033e1541f6a81972e7d" FOREIGN KEY ("tag_id") REFERENCES "tags" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, PRIMARY KEY ("task_id", "tag_id"))`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_task_tags"("task_id", "tag_id") SELECT "task_id", "tag_id" FROM "task_tags"`,
    );
    await queryRunner.query(`DROP TABLE "task_tags"`);
    await queryRunner.query(
      `ALTER TABLE "temporary_task_tags" RENAME TO "task_tags"`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_f883135d033e1541f6a81972e7" ON "task_tags" ("tag_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_e0470a4ecf67fff60d1c22feef"`);
    await queryRunner.query(`DROP INDEX "IDX_055dfbbfb9d8203956e24df5bd"`);
    await queryRunner.query(`DROP INDEX "IDX_9dce028e1d9addcde15b83a8bf"`);
    await queryRunner.query(`DROP INDEX "IDX_d94d89c9ec19bc4470e3368c90"`);
    await queryRunner.query(`DROP INDEX "IDX_19d3a3ec0d45f4cf9ad8935fdf"`);
    await queryRunner.query(`DROP INDEX "IDX_d67e0d56d374ba24194bebbab8"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_tasks" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "version" integer NOT NULL DEFAULT (1), "owner_user_id" varchar, "deleted_at" datetime, "cold_stored_at" datetime, "assignee_user_id" varchar, "category_id" varchar NOT NULL, "goal_id" varchar, "title" varchar(300) NOT NULL, "notes" text, "priority" varchar CHECK( "priority" IN ('high','medium','low') ) NOT NULL DEFAULT ('medium'), "due_date" date, "due_time" varchar(5), "status" varchar CHECK( "status" IN ('open','done','onHold') ) NOT NULL DEFAULT ('open'), "hold_until" datetime, "repeat_mode" varchar CHECK( "repeat_mode" IN ('none','schedule','interval') ) NOT NULL DEFAULT ('none'), "repeat_rule" varchar(500), "repeat_every" integer, "repeat_unit" varchar CHECK( "repeat_unit" IN ('day','week','month','year') ), "completed_at" datetime, "sort_order" integer NOT NULL DEFAULT (0), CONSTRAINT "FK_e0470a4ecf67fff60d1c22feefe" FOREIGN KEY ("household_id") REFERENCES "households" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_055dfbbfb9d8203956e24df5bda" FOREIGN KEY ("owner_user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_9dce028e1d9addcde15b83a8bf2" FOREIGN KEY ("assignee_user_id") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE NO ACTION, CONSTRAINT "FK_d94d89c9ec19bc4470e3368c905" FOREIGN KEY ("category_id") REFERENCES "categories" ("id") ON DELETE RESTRICT ON UPDATE NO ACTION, CONSTRAINT "FK_19d3a3ec0d45f4cf9ad8935fdfe" FOREIGN KEY ("goal_id") REFERENCES "goals" ("id") ON DELETE SET NULL ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_tasks"("id", "created_at", "updated_at", "household_id", "version", "owner_user_id", "deleted_at", "cold_stored_at", "assignee_user_id", "category_id", "goal_id", "title", "notes", "priority", "due_date", "due_time", "status", "hold_until", "repeat_mode", "repeat_rule", "repeat_every", "repeat_unit", "completed_at", "sort_order") SELECT "id", "created_at", "updated_at", "household_id", "version", "owner_user_id", "deleted_at", "cold_stored_at", "assignee_user_id", "category_id", "goal_id", "title", "notes", "priority", "due_date", "due_time", "status", "hold_until", "repeat_mode", "repeat_rule", "repeat_every", "repeat_unit", "completed_at", "sort_order" FROM "tasks"`,
    );
    await queryRunner.query(`DROP TABLE "tasks"`);
    await queryRunner.query(`ALTER TABLE "temporary_tasks" RENAME TO "tasks"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_e0470a4ecf67fff60d1c22feef" ON "tasks" ("household_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_055dfbbfb9d8203956e24df5bd" ON "tasks" ("owner_user_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_9dce028e1d9addcde15b83a8bf" ON "tasks" ("assignee_user_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_d94d89c9ec19bc4470e3368c90" ON "tasks" ("category_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_19d3a3ec0d45f4cf9ad8935fdf" ON "tasks" ("goal_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_d67e0d56d374ba24194bebbab8" ON "tasks" ("household_id", "status", "due_date") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_80a01e02eb18aa620c3aab52ba"`);
    await queryRunner.query(`DROP INDEX "IDX_e62fd181b97caa6b150b09220b"`);
    await queryRunner.query(`DROP INDEX "IDX_0cd963ea6ef91dda206194e0dd"`);
    await queryRunner.query(`DROP INDEX "IDX_ec3648b85f6af7eafe865a3257"`);
    await queryRunner.query(`DROP INDEX "IDX_095b88cafed90475ab48c0f5ef"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_attachments" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "version" integer NOT NULL DEFAULT (1), "task_id" varchar NOT NULL, "uploaded_by_user_id" varchar, "file_name" varchar(255) NOT NULL, "mime_type" varchar(127) NOT NULL, "size_bytes" integer NOT NULL, "storage_key" varchar(255) NOT NULL, "sha256" varchar(64) NOT NULL, "deleted_at" datetime, CONSTRAINT "FK_80a01e02eb18aa620c3aab52baa" FOREIGN KEY ("household_id") REFERENCES "households" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_e62fd181b97caa6b150b09220b1" FOREIGN KEY ("task_id") REFERENCES "tasks" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_0cd963ea6ef91dda206194e0ddb" FOREIGN KEY ("uploaded_by_user_id") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_attachments"("id", "created_at", "updated_at", "household_id", "version", "task_id", "uploaded_by_user_id", "file_name", "mime_type", "size_bytes", "storage_key", "sha256", "deleted_at") SELECT "id", "created_at", "updated_at", "household_id", "version", "task_id", "uploaded_by_user_id", "file_name", "mime_type", "size_bytes", "storage_key", "sha256", "deleted_at" FROM "attachments"`,
    );
    await queryRunner.query(`DROP TABLE "attachments"`);
    await queryRunner.query(
      `ALTER TABLE "temporary_attachments" RENAME TO "attachments"`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_80a01e02eb18aa620c3aab52ba" ON "attachments" ("household_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_e62fd181b97caa6b150b09220b" ON "attachments" ("task_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_0cd963ea6ef91dda206194e0dd" ON "attachments" ("uploaded_by_user_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_ec3648b85f6af7eafe865a3257" ON "attachments" ("storage_key") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_095b88cafed90475ab48c0f5ef" ON "attachments" ("sha256") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_3c06085898631438b3bc9f48ab"`);
    await queryRunner.query(`DROP INDEX "IDX_9ff5ade37f97e224f67596ab6e"`);
    await queryRunner.query(`DROP INDEX "IDX_d8bdf28149482e6807cee903d9"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_messages" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "version" integer NOT NULL DEFAULT (1), "task_id" varchar NOT NULL, "author_user_id" varchar, "body" text NOT NULL, "edited_at" datetime, "deleted_at" datetime, CONSTRAINT "FK_3c06085898631438b3bc9f48abc" FOREIGN KEY ("household_id") REFERENCES "households" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_5013aa71b31e81cde2ac45a54e9" FOREIGN KEY ("task_id") REFERENCES "tasks" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_9ff5ade37f97e224f67596ab6e0" FOREIGN KEY ("author_user_id") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_messages"("id", "created_at", "updated_at", "household_id", "version", "task_id", "author_user_id", "body", "edited_at", "deleted_at") SELECT "id", "created_at", "updated_at", "household_id", "version", "task_id", "author_user_id", "body", "edited_at", "deleted_at" FROM "messages"`,
    );
    await queryRunner.query(`DROP TABLE "messages"`);
    await queryRunner.query(
      `ALTER TABLE "temporary_messages" RENAME TO "messages"`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_3c06085898631438b3bc9f48ab" ON "messages" ("household_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_9ff5ade37f97e224f67596ab6e" ON "messages" ("author_user_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_d8bdf28149482e6807cee903d9" ON "messages" ("task_id", "created_at") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_afeffc0883f1ad1e2a9491ab97"`);
    await queryRunner.query(`DROP INDEX "IDX_c2725f2a97f0591e162a8a9d59"`);
    await queryRunner.query(`DROP INDEX "IDX_b62dd08582de8728aefbd215f9"`);
    await queryRunner.query(`DROP INDEX "IDX_f787bb0ddb0027646101c8e22b"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_completions" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "version" integer NOT NULL DEFAULT (1), "task_id" varchar NOT NULL, "completed_by_user_id" varchar, "completed_at" datetime NOT NULL, "due_date_was" date, "checked_by_user_id" varchar, CONSTRAINT "FK_afeffc0883f1ad1e2a9491ab979" FOREIGN KEY ("household_id") REFERENCES "households" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_67f3fe770aab5641ca39e6124fd" FOREIGN KEY ("task_id") REFERENCES "tasks" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_c2725f2a97f0591e162a8a9d596" FOREIGN KEY ("completed_by_user_id") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE NO ACTION, CONSTRAINT "FK_b62dd08582de8728aefbd215f9c" FOREIGN KEY ("checked_by_user_id") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_completions"("id", "created_at", "updated_at", "household_id", "version", "task_id", "completed_by_user_id", "completed_at", "due_date_was", "checked_by_user_id") SELECT "id", "created_at", "updated_at", "household_id", "version", "task_id", "completed_by_user_id", "completed_at", "due_date_was", "checked_by_user_id" FROM "completions"`,
    );
    await queryRunner.query(`DROP TABLE "completions"`);
    await queryRunner.query(
      `ALTER TABLE "temporary_completions" RENAME TO "completions"`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_afeffc0883f1ad1e2a9491ab97" ON "completions" ("household_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_c2725f2a97f0591e162a8a9d59" ON "completions" ("completed_by_user_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_b62dd08582de8728aefbd215f9" ON "completions" ("checked_by_user_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_f787bb0ddb0027646101c8e22b" ON "completions" ("task_id", "completed_at") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_6e8bfa2fa4f9ab5b293b775c88"`);
    await queryRunner.query(`DROP INDEX "IDX_12c2ec1be1f5a8e321c0402282"`);
    await queryRunner.query(`DROP INDEX "IDX_fbdfb8aa0108ba3f6e1a1ab200"`);
    await queryRunner.query(`DROP INDEX "IDX_c46375ac2fce9f4fd6c6e85d79"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_day_placements" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "version" integer NOT NULL DEFAULT (1), "user_id" varchar NOT NULL, "task_id" varchar NOT NULL, "date" date NOT NULL, "position" integer NOT NULL, "list_size" integer NOT NULL, CONSTRAINT "FK_6e8bfa2fa4f9ab5b293b775c886" FOREIGN KEY ("household_id") REFERENCES "households" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_648b005511ba2286e46eb177a62" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_12c2ec1be1f5a8e321c0402282e" FOREIGN KEY ("task_id") REFERENCES "tasks" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_day_placements"("id", "created_at", "updated_at", "household_id", "version", "user_id", "task_id", "date", "position", "list_size") SELECT "id", "created_at", "updated_at", "household_id", "version", "user_id", "task_id", "date", "position", "list_size" FROM "day_placements"`,
    );
    await queryRunner.query(`DROP TABLE "day_placements"`);
    await queryRunner.query(
      `ALTER TABLE "temporary_day_placements" RENAME TO "day_placements"`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_6e8bfa2fa4f9ab5b293b775c88" ON "day_placements" ("household_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_12c2ec1be1f5a8e321c0402282" ON "day_placements" ("task_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_fbdfb8aa0108ba3f6e1a1ab200" ON "day_placements" ("user_id", "date") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_c46375ac2fce9f4fd6c6e85d79" ON "day_placements" ("user_id", "task_id", "date") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_1496739d0b0be2df515f83b259"`);
    await queryRunner.query(`DROP INDEX "IDX_974078c6331d54b72bd716c62d"`);
    await queryRunner.query(`DROP INDEX "IDX_2e2d0005759d8e519f0466bf83"`);
    await queryRunner.query(`DROP INDEX "IDX_4aa97d0cdad7f77cf37afbeac3"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_task_requests" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "version" integer NOT NULL DEFAULT (1), "task_id" varchar NOT NULL, "from_user_id" varchar NOT NULL, "to_user_id" varchar NOT NULL, "status" varchar CHECK( "status" IN ('asked','accepted','declined','withdrawn') ) NOT NULL DEFAULT ('asked'), "message" text, "reply_message" text, "responded_at" datetime, CONSTRAINT "FK_1496739d0b0be2df515f83b2595" FOREIGN KEY ("household_id") REFERENCES "households" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_974078c6331d54b72bd716c62db" FOREIGN KEY ("task_id") REFERENCES "tasks" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_2e2d0005759d8e519f0466bf83c" FOREIGN KEY ("from_user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_4aa97d0cdad7f77cf37afbeac3d" FOREIGN KEY ("to_user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_task_requests"("id", "created_at", "updated_at", "household_id", "version", "task_id", "from_user_id", "to_user_id", "status", "message", "reply_message", "responded_at") SELECT "id", "created_at", "updated_at", "household_id", "version", "task_id", "from_user_id", "to_user_id", "status", "message", "reply_message", "responded_at" FROM "task_requests"`,
    );
    await queryRunner.query(`DROP TABLE "task_requests"`);
    await queryRunner.query(
      `ALTER TABLE "temporary_task_requests" RENAME TO "task_requests"`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_1496739d0b0be2df515f83b259" ON "task_requests" ("household_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_974078c6331d54b72bd716c62d" ON "task_requests" ("task_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_2e2d0005759d8e519f0466bf83" ON "task_requests" ("from_user_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_4aa97d0cdad7f77cf37afbeac3" ON "task_requests" ("to_user_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_02227b9a8a34a808e3e23800b0"`);
    await queryRunner.query(`DROP INDEX "IDX_81b80835fab9dcadaebc6d168a"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_passkeys" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "user_id" varchar NOT NULL, "credential_id" varchar NOT NULL, "public_key" text NOT NULL, "counter" integer NOT NULL DEFAULT (0), "label" varchar(120), "last_used_at" datetime, CONSTRAINT "FK_02227b9a8a34a808e3e23800b00" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_passkeys"("id", "created_at", "updated_at", "user_id", "credential_id", "public_key", "counter", "label", "last_used_at") SELECT "id", "created_at", "updated_at", "user_id", "credential_id", "public_key", "counter", "label", "last_used_at" FROM "passkeys"`,
    );
    await queryRunner.query(`DROP TABLE "passkeys"`);
    await queryRunner.query(
      `ALTER TABLE "temporary_passkeys" RENAME TO "passkeys"`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_02227b9a8a34a808e3e23800b0" ON "passkeys" ("user_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_81b80835fab9dcadaebc6d168a" ON "passkeys" ("credential_id") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_81b80835fab9dcadaebc6d168a"`);
    await queryRunner.query(`DROP INDEX "IDX_02227b9a8a34a808e3e23800b0"`);
    await queryRunner.query(
      `ALTER TABLE "passkeys" RENAME TO "temporary_passkeys"`,
    );
    await queryRunner.query(
      `CREATE TABLE "passkeys" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "user_id" varchar NOT NULL, "credential_id" varchar NOT NULL, "public_key" text NOT NULL, "counter" integer NOT NULL DEFAULT (0), "label" varchar(120), "last_used_at" datetime)`,
    );
    await queryRunner.query(
      `INSERT INTO "passkeys"("id", "created_at", "updated_at", "user_id", "credential_id", "public_key", "counter", "label", "last_used_at") SELECT "id", "created_at", "updated_at", "user_id", "credential_id", "public_key", "counter", "label", "last_used_at" FROM "temporary_passkeys"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_passkeys"`);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_81b80835fab9dcadaebc6d168a" ON "passkeys" ("credential_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_02227b9a8a34a808e3e23800b0" ON "passkeys" ("user_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_4aa97d0cdad7f77cf37afbeac3"`);
    await queryRunner.query(`DROP INDEX "IDX_2e2d0005759d8e519f0466bf83"`);
    await queryRunner.query(`DROP INDEX "IDX_974078c6331d54b72bd716c62d"`);
    await queryRunner.query(`DROP INDEX "IDX_1496739d0b0be2df515f83b259"`);
    await queryRunner.query(
      `ALTER TABLE "task_requests" RENAME TO "temporary_task_requests"`,
    );
    await queryRunner.query(
      `CREATE TABLE "task_requests" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "version" integer NOT NULL DEFAULT (1), "task_id" varchar NOT NULL, "from_user_id" varchar NOT NULL, "to_user_id" varchar NOT NULL, "status" varchar CHECK( "status" IN ('asked','accepted','declined','withdrawn') ) NOT NULL DEFAULT ('asked'), "message" text, "reply_message" text, "responded_at" datetime)`,
    );
    await queryRunner.query(
      `INSERT INTO "task_requests"("id", "created_at", "updated_at", "household_id", "version", "task_id", "from_user_id", "to_user_id", "status", "message", "reply_message", "responded_at") SELECT "id", "created_at", "updated_at", "household_id", "version", "task_id", "from_user_id", "to_user_id", "status", "message", "reply_message", "responded_at" FROM "temporary_task_requests"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_task_requests"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_4aa97d0cdad7f77cf37afbeac3" ON "task_requests" ("to_user_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_2e2d0005759d8e519f0466bf83" ON "task_requests" ("from_user_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_974078c6331d54b72bd716c62d" ON "task_requests" ("task_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_1496739d0b0be2df515f83b259" ON "task_requests" ("household_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_c46375ac2fce9f4fd6c6e85d79"`);
    await queryRunner.query(`DROP INDEX "IDX_fbdfb8aa0108ba3f6e1a1ab200"`);
    await queryRunner.query(`DROP INDEX "IDX_12c2ec1be1f5a8e321c0402282"`);
    await queryRunner.query(`DROP INDEX "IDX_6e8bfa2fa4f9ab5b293b775c88"`);
    await queryRunner.query(
      `ALTER TABLE "day_placements" RENAME TO "temporary_day_placements"`,
    );
    await queryRunner.query(
      `CREATE TABLE "day_placements" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "version" integer NOT NULL DEFAULT (1), "user_id" varchar NOT NULL, "task_id" varchar NOT NULL, "date" date NOT NULL, "position" integer NOT NULL, "list_size" integer NOT NULL)`,
    );
    await queryRunner.query(
      `INSERT INTO "day_placements"("id", "created_at", "updated_at", "household_id", "version", "user_id", "task_id", "date", "position", "list_size") SELECT "id", "created_at", "updated_at", "household_id", "version", "user_id", "task_id", "date", "position", "list_size" FROM "temporary_day_placements"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_day_placements"`);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_c46375ac2fce9f4fd6c6e85d79" ON "day_placements" ("user_id", "task_id", "date") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_fbdfb8aa0108ba3f6e1a1ab200" ON "day_placements" ("user_id", "date") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_12c2ec1be1f5a8e321c0402282" ON "day_placements" ("task_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_6e8bfa2fa4f9ab5b293b775c88" ON "day_placements" ("household_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_f787bb0ddb0027646101c8e22b"`);
    await queryRunner.query(`DROP INDEX "IDX_b62dd08582de8728aefbd215f9"`);
    await queryRunner.query(`DROP INDEX "IDX_c2725f2a97f0591e162a8a9d59"`);
    await queryRunner.query(`DROP INDEX "IDX_afeffc0883f1ad1e2a9491ab97"`);
    await queryRunner.query(
      `ALTER TABLE "completions" RENAME TO "temporary_completions"`,
    );
    await queryRunner.query(
      `CREATE TABLE "completions" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "version" integer NOT NULL DEFAULT (1), "task_id" varchar NOT NULL, "completed_by_user_id" varchar, "completed_at" datetime NOT NULL, "due_date_was" date, "checked_by_user_id" varchar)`,
    );
    await queryRunner.query(
      `INSERT INTO "completions"("id", "created_at", "updated_at", "household_id", "version", "task_id", "completed_by_user_id", "completed_at", "due_date_was", "checked_by_user_id") SELECT "id", "created_at", "updated_at", "household_id", "version", "task_id", "completed_by_user_id", "completed_at", "due_date_was", "checked_by_user_id" FROM "temporary_completions"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_completions"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_f787bb0ddb0027646101c8e22b" ON "completions" ("task_id", "completed_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_b62dd08582de8728aefbd215f9" ON "completions" ("checked_by_user_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_c2725f2a97f0591e162a8a9d59" ON "completions" ("completed_by_user_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_afeffc0883f1ad1e2a9491ab97" ON "completions" ("household_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_d8bdf28149482e6807cee903d9"`);
    await queryRunner.query(`DROP INDEX "IDX_9ff5ade37f97e224f67596ab6e"`);
    await queryRunner.query(`DROP INDEX "IDX_3c06085898631438b3bc9f48ab"`);
    await queryRunner.query(
      `ALTER TABLE "messages" RENAME TO "temporary_messages"`,
    );
    await queryRunner.query(
      `CREATE TABLE "messages" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "version" integer NOT NULL DEFAULT (1), "task_id" varchar NOT NULL, "author_user_id" varchar, "body" text NOT NULL, "edited_at" datetime, "deleted_at" datetime)`,
    );
    await queryRunner.query(
      `INSERT INTO "messages"("id", "created_at", "updated_at", "household_id", "version", "task_id", "author_user_id", "body", "edited_at", "deleted_at") SELECT "id", "created_at", "updated_at", "household_id", "version", "task_id", "author_user_id", "body", "edited_at", "deleted_at" FROM "temporary_messages"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_messages"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_d8bdf28149482e6807cee903d9" ON "messages" ("task_id", "created_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_9ff5ade37f97e224f67596ab6e" ON "messages" ("author_user_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_3c06085898631438b3bc9f48ab" ON "messages" ("household_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_095b88cafed90475ab48c0f5ef"`);
    await queryRunner.query(`DROP INDEX "IDX_ec3648b85f6af7eafe865a3257"`);
    await queryRunner.query(`DROP INDEX "IDX_0cd963ea6ef91dda206194e0dd"`);
    await queryRunner.query(`DROP INDEX "IDX_e62fd181b97caa6b150b09220b"`);
    await queryRunner.query(`DROP INDEX "IDX_80a01e02eb18aa620c3aab52ba"`);
    await queryRunner.query(
      `ALTER TABLE "attachments" RENAME TO "temporary_attachments"`,
    );
    await queryRunner.query(
      `CREATE TABLE "attachments" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "version" integer NOT NULL DEFAULT (1), "task_id" varchar NOT NULL, "uploaded_by_user_id" varchar, "file_name" varchar(255) NOT NULL, "mime_type" varchar(127) NOT NULL, "size_bytes" integer NOT NULL, "storage_key" varchar(255) NOT NULL, "sha256" varchar(64) NOT NULL, "deleted_at" datetime)`,
    );
    await queryRunner.query(
      `INSERT INTO "attachments"("id", "created_at", "updated_at", "household_id", "version", "task_id", "uploaded_by_user_id", "file_name", "mime_type", "size_bytes", "storage_key", "sha256", "deleted_at") SELECT "id", "created_at", "updated_at", "household_id", "version", "task_id", "uploaded_by_user_id", "file_name", "mime_type", "size_bytes", "storage_key", "sha256", "deleted_at" FROM "temporary_attachments"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_attachments"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_095b88cafed90475ab48c0f5ef" ON "attachments" ("sha256") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_ec3648b85f6af7eafe865a3257" ON "attachments" ("storage_key") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_0cd963ea6ef91dda206194e0dd" ON "attachments" ("uploaded_by_user_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_e62fd181b97caa6b150b09220b" ON "attachments" ("task_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_80a01e02eb18aa620c3aab52ba" ON "attachments" ("household_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_d67e0d56d374ba24194bebbab8"`);
    await queryRunner.query(`DROP INDEX "IDX_19d3a3ec0d45f4cf9ad8935fdf"`);
    await queryRunner.query(`DROP INDEX "IDX_d94d89c9ec19bc4470e3368c90"`);
    await queryRunner.query(`DROP INDEX "IDX_9dce028e1d9addcde15b83a8bf"`);
    await queryRunner.query(`DROP INDEX "IDX_055dfbbfb9d8203956e24df5bd"`);
    await queryRunner.query(`DROP INDEX "IDX_e0470a4ecf67fff60d1c22feef"`);
    await queryRunner.query(`ALTER TABLE "tasks" RENAME TO "temporary_tasks"`);
    await queryRunner.query(
      `CREATE TABLE "tasks" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "version" integer NOT NULL DEFAULT (1), "owner_user_id" varchar, "deleted_at" datetime, "cold_stored_at" datetime, "assignee_user_id" varchar, "category_id" varchar NOT NULL, "goal_id" varchar, "title" varchar(300) NOT NULL, "notes" text, "priority" varchar CHECK( "priority" IN ('high','medium','low') ) NOT NULL DEFAULT ('medium'), "due_date" date, "due_time" varchar(5), "status" varchar CHECK( "status" IN ('open','done','onHold') ) NOT NULL DEFAULT ('open'), "hold_until" datetime, "repeat_mode" varchar CHECK( "repeat_mode" IN ('none','schedule','interval') ) NOT NULL DEFAULT ('none'), "repeat_rule" varchar(500), "repeat_every" integer, "repeat_unit" varchar CHECK( "repeat_unit" IN ('day','week','month','year') ), "completed_at" datetime, "sort_order" integer NOT NULL DEFAULT (0))`,
    );
    await queryRunner.query(
      `INSERT INTO "tasks"("id", "created_at", "updated_at", "household_id", "version", "owner_user_id", "deleted_at", "cold_stored_at", "assignee_user_id", "category_id", "goal_id", "title", "notes", "priority", "due_date", "due_time", "status", "hold_until", "repeat_mode", "repeat_rule", "repeat_every", "repeat_unit", "completed_at", "sort_order") SELECT "id", "created_at", "updated_at", "household_id", "version", "owner_user_id", "deleted_at", "cold_stored_at", "assignee_user_id", "category_id", "goal_id", "title", "notes", "priority", "due_date", "due_time", "status", "hold_until", "repeat_mode", "repeat_rule", "repeat_every", "repeat_unit", "completed_at", "sort_order" FROM "temporary_tasks"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_tasks"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_d67e0d56d374ba24194bebbab8" ON "tasks" ("household_id", "status", "due_date") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_19d3a3ec0d45f4cf9ad8935fdf" ON "tasks" ("goal_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_d94d89c9ec19bc4470e3368c90" ON "tasks" ("category_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_9dce028e1d9addcde15b83a8bf" ON "tasks" ("assignee_user_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_055dfbbfb9d8203956e24df5bd" ON "tasks" ("owner_user_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_e0470a4ecf67fff60d1c22feef" ON "tasks" ("household_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_f883135d033e1541f6a81972e7"`);
    await queryRunner.query(
      `ALTER TABLE "task_tags" RENAME TO "temporary_task_tags"`,
    );
    await queryRunner.query(
      `CREATE TABLE "task_tags" ("task_id" varchar NOT NULL, "tag_id" varchar NOT NULL, PRIMARY KEY ("task_id", "tag_id"))`,
    );
    await queryRunner.query(
      `INSERT INTO "task_tags"("task_id", "tag_id") SELECT "task_id", "tag_id" FROM "temporary_task_tags"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_task_tags"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_f883135d033e1541f6a81972e7" ON "task_tags" ("tag_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_63f7085177cbab5d8be95d66c3"`);
    await queryRunner.query(`DROP INDEX "IDX_b5c1804e84d748d95bb121a5da"`);
    await queryRunner.query(`ALTER TABLE "tags" RENAME TO "temporary_tags"`);
    await queryRunner.query(
      `CREATE TABLE "tags" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "version" integer NOT NULL DEFAULT (1), "owner_user_id" varchar, "deleted_at" datetime, "cold_stored_at" datetime, "name" varchar(60) NOT NULL, "color" varchar(9))`,
    );
    await queryRunner.query(
      `INSERT INTO "tags"("id", "created_at", "updated_at", "household_id", "version", "owner_user_id", "deleted_at", "cold_stored_at", "name", "color") SELECT "id", "created_at", "updated_at", "household_id", "version", "owner_user_id", "deleted_at", "cold_stored_at", "name", "color" FROM "temporary_tags"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_tags"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_63f7085177cbab5d8be95d66c3" ON "tags" ("owner_user_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_b5c1804e84d748d95bb121a5da" ON "tags" ("household_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_be4002db4cc6e2d20577f48ddf"`);
    await queryRunner.query(`DROP INDEX "IDX_a8e9bc8f8d678535484e7655ac"`);
    await queryRunner.query(
      `ALTER TABLE "sub_tasks" RENAME TO "temporary_sub_tasks"`,
    );
    await queryRunner.query(
      `CREATE TABLE "sub_tasks" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "version" integer NOT NULL DEFAULT (1), "task_id" varchar NOT NULL, "title" varchar(300) NOT NULL, "done" boolean NOT NULL DEFAULT (0), "sort_order" integer NOT NULL DEFAULT (0))`,
    );
    await queryRunner.query(
      `INSERT INTO "sub_tasks"("id", "created_at", "updated_at", "household_id", "version", "task_id", "title", "done", "sort_order") SELECT "id", "created_at", "updated_at", "household_id", "version", "task_id", "title", "done", "sort_order" FROM "temporary_sub_tasks"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_sub_tasks"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_be4002db4cc6e2d20577f48ddf" ON "sub_tasks" ("task_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_a8e9bc8f8d678535484e7655ac" ON "sub_tasks" ("household_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_dc822f74ea0fd833028eff0704"`);
    await queryRunner.query(`DROP INDEX "IDX_cade81b39b797e5ef39d200c5f"`);
    await queryRunner.query(`DROP INDEX "IDX_527710c585cb69a5e4cfa610c0"`);
    await queryRunner.query(`ALTER TABLE "goals" RENAME TO "temporary_goals"`);
    await queryRunner.query(
      `CREATE TABLE "goals" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "version" integer NOT NULL DEFAULT (1), "owner_user_id" varchar, "deleted_at" datetime, "cold_stored_at" datetime, "category_id" varchar NOT NULL, "title" varchar(200) NOT NULL, "why" text, "notes" text, "status" varchar CHECK( "status" IN ('active','onHold','achieved') ) NOT NULL DEFAULT ('active'), "hold_until" datetime, "sort_order" integer NOT NULL DEFAULT (0))`,
    );
    await queryRunner.query(
      `INSERT INTO "goals"("id", "created_at", "updated_at", "household_id", "version", "owner_user_id", "deleted_at", "cold_stored_at", "category_id", "title", "why", "notes", "status", "hold_until", "sort_order") SELECT "id", "created_at", "updated_at", "household_id", "version", "owner_user_id", "deleted_at", "cold_stored_at", "category_id", "title", "why", "notes", "status", "hold_until", "sort_order" FROM "temporary_goals"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_goals"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_dc822f74ea0fd833028eff0704" ON "goals" ("category_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_cade81b39b797e5ef39d200c5f" ON "goals" ("owner_user_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_527710c585cb69a5e4cfa610c0" ON "goals" ("household_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_796a3b7837b37e19a06c964b7e"`);
    await queryRunner.query(`DROP INDEX "IDX_e81097d72953140f474bbc894e"`);
    await queryRunner.query(
      `ALTER TABLE "categories" RENAME TO "temporary_categories"`,
    );
    await queryRunner.query(
      `CREATE TABLE "categories" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "version" integer NOT NULL DEFAULT (1), "owner_user_id" varchar, "deleted_at" datetime, "cold_stored_at" datetime, "name" varchar(80) NOT NULL, "icon" varchar(64) NOT NULL, "color" varchar(9) NOT NULL, "sort_order" integer NOT NULL DEFAULT (0))`,
    );
    await queryRunner.query(
      `INSERT INTO "categories"("id", "created_at", "updated_at", "household_id", "version", "owner_user_id", "deleted_at", "cold_stored_at", "name", "icon", "color", "sort_order") SELECT "id", "created_at", "updated_at", "household_id", "version", "owner_user_id", "deleted_at", "cold_stored_at", "name", "icon", "color", "sort_order" FROM "temporary_categories"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_categories"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_796a3b7837b37e19a06c964b7e" ON "categories" ("owner_user_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_e81097d72953140f474bbc894e" ON "categories" ("household_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_56ac199f0cc7cd43a3800b7ca1"`);
    await queryRunner.query(`DROP INDEX "IDX_ed89ca1991d90d0c3411303d48"`);
    await queryRunner.query(`DROP INDEX "IDX_93aef228d982a87e084d43a6fb"`);
    await queryRunner.query(
      `ALTER TABLE "affirmations" RENAME TO "temporary_affirmations"`,
    );
    await queryRunner.query(
      `CREATE TABLE "affirmations" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "version" integer NOT NULL DEFAULT (1), "owner_user_id" varchar, "deleted_at" datetime, "cold_stored_at" datetime, "bucket" varchar CHECK( "bucket" IN ('greeting','encouragement','rest','celebration','reminder') ) NOT NULL, "text" varchar(300) NOT NULL, "times_of_day" text NOT NULL DEFAULT ('[]'), "seasons" text NOT NULL DEFAULT ('[]'), "enabled" boolean NOT NULL DEFAULT (1))`,
    );
    await queryRunner.query(
      `INSERT INTO "affirmations"("id", "created_at", "updated_at", "household_id", "version", "owner_user_id", "deleted_at", "cold_stored_at", "bucket", "text", "times_of_day", "seasons", "enabled") SELECT "id", "created_at", "updated_at", "household_id", "version", "owner_user_id", "deleted_at", "cold_stored_at", "bucket", "text", "times_of_day", "seasons", "enabled" FROM "temporary_affirmations"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_affirmations"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_56ac199f0cc7cd43a3800b7ca1" ON "affirmations" ("household_id", "bucket") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ed89ca1991d90d0c3411303d48" ON "affirmations" ("owner_user_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_93aef228d982a87e084d43a6fb" ON "affirmations" ("household_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_97672ac88f789774dd47f7c8be"`);
    await queryRunner.query(`DROP INDEX "IDX_a5a4e0571994849d6d4b868108"`);
    await queryRunner.query(`ALTER TABLE "users" RENAME TO "temporary_users"`);
    await queryRunner.query(
      `CREATE TABLE "users" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "display_name" varchar(120) NOT NULL, "email" varchar(254), "password_hash" varchar, "role" varchar CHECK( "role" IN ('adult','child') ) NOT NULL DEFAULT ('adult'), "totp_secret" varchar, "timezone" varchar(64) NOT NULL DEFAULT ('UTC'), "theme" varchar CHECK( "theme" IN ('meadow','evening','shoreline') ) NOT NULL DEFAULT ('meadow'))`,
    );
    await queryRunner.query(
      `INSERT INTO "users"("id", "created_at", "updated_at", "household_id", "display_name", "email", "password_hash", "role", "totp_secret", "timezone", "theme") SELECT "id", "created_at", "updated_at", "household_id", "display_name", "email", "password_hash", "role", "totp_secret", "timezone", "theme" FROM "temporary_users"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_users"`);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_97672ac88f789774dd47f7c8be" ON "users" ("email") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_a5a4e0571994849d6d4b868108" ON "users" ("household_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_81b80835fab9dcadaebc6d168a"`);
    await queryRunner.query(`DROP INDEX "IDX_02227b9a8a34a808e3e23800b0"`);
    await queryRunner.query(`DROP TABLE "passkeys"`);
    await queryRunner.query(`DROP INDEX "IDX_4aa97d0cdad7f77cf37afbeac3"`);
    await queryRunner.query(`DROP INDEX "IDX_2e2d0005759d8e519f0466bf83"`);
    await queryRunner.query(`DROP INDEX "IDX_974078c6331d54b72bd716c62d"`);
    await queryRunner.query(`DROP INDEX "IDX_1496739d0b0be2df515f83b259"`);
    await queryRunner.query(`DROP TABLE "task_requests"`);
    await queryRunner.query(`DROP INDEX "IDX_c46375ac2fce9f4fd6c6e85d79"`);
    await queryRunner.query(`DROP INDEX "IDX_fbdfb8aa0108ba3f6e1a1ab200"`);
    await queryRunner.query(`DROP INDEX "IDX_12c2ec1be1f5a8e321c0402282"`);
    await queryRunner.query(`DROP INDEX "IDX_6e8bfa2fa4f9ab5b293b775c88"`);
    await queryRunner.query(`DROP TABLE "day_placements"`);
    await queryRunner.query(`DROP INDEX "IDX_f787bb0ddb0027646101c8e22b"`);
    await queryRunner.query(`DROP INDEX "IDX_b62dd08582de8728aefbd215f9"`);
    await queryRunner.query(`DROP INDEX "IDX_c2725f2a97f0591e162a8a9d59"`);
    await queryRunner.query(`DROP INDEX "IDX_afeffc0883f1ad1e2a9491ab97"`);
    await queryRunner.query(`DROP TABLE "completions"`);
    await queryRunner.query(`DROP INDEX "IDX_d8bdf28149482e6807cee903d9"`);
    await queryRunner.query(`DROP INDEX "IDX_9ff5ade37f97e224f67596ab6e"`);
    await queryRunner.query(`DROP INDEX "IDX_3c06085898631438b3bc9f48ab"`);
    await queryRunner.query(`DROP TABLE "messages"`);
    await queryRunner.query(`DROP INDEX "IDX_095b88cafed90475ab48c0f5ef"`);
    await queryRunner.query(`DROP INDEX "IDX_ec3648b85f6af7eafe865a3257"`);
    await queryRunner.query(`DROP INDEX "IDX_0cd963ea6ef91dda206194e0dd"`);
    await queryRunner.query(`DROP INDEX "IDX_e62fd181b97caa6b150b09220b"`);
    await queryRunner.query(`DROP INDEX "IDX_80a01e02eb18aa620c3aab52ba"`);
    await queryRunner.query(`DROP TABLE "attachments"`);
    await queryRunner.query(`DROP INDEX "IDX_d67e0d56d374ba24194bebbab8"`);
    await queryRunner.query(`DROP INDEX "IDX_19d3a3ec0d45f4cf9ad8935fdf"`);
    await queryRunner.query(`DROP INDEX "IDX_d94d89c9ec19bc4470e3368c90"`);
    await queryRunner.query(`DROP INDEX "IDX_9dce028e1d9addcde15b83a8bf"`);
    await queryRunner.query(`DROP INDEX "IDX_055dfbbfb9d8203956e24df5bd"`);
    await queryRunner.query(`DROP INDEX "IDX_e0470a4ecf67fff60d1c22feef"`);
    await queryRunner.query(`DROP TABLE "tasks"`);
    await queryRunner.query(`DROP INDEX "IDX_f883135d033e1541f6a81972e7"`);
    await queryRunner.query(`DROP TABLE "task_tags"`);
    await queryRunner.query(`DROP INDEX "IDX_63f7085177cbab5d8be95d66c3"`);
    await queryRunner.query(`DROP INDEX "IDX_b5c1804e84d748d95bb121a5da"`);
    await queryRunner.query(`DROP TABLE "tags"`);
    await queryRunner.query(`DROP INDEX "IDX_be4002db4cc6e2d20577f48ddf"`);
    await queryRunner.query(`DROP INDEX "IDX_a8e9bc8f8d678535484e7655ac"`);
    await queryRunner.query(`DROP TABLE "sub_tasks"`);
    await queryRunner.query(`DROP INDEX "IDX_dc822f74ea0fd833028eff0704"`);
    await queryRunner.query(`DROP INDEX "IDX_cade81b39b797e5ef39d200c5f"`);
    await queryRunner.query(`DROP INDEX "IDX_527710c585cb69a5e4cfa610c0"`);
    await queryRunner.query(`DROP TABLE "goals"`);
    await queryRunner.query(`DROP INDEX "IDX_796a3b7837b37e19a06c964b7e"`);
    await queryRunner.query(`DROP INDEX "IDX_e81097d72953140f474bbc894e"`);
    await queryRunner.query(`DROP TABLE "categories"`);
    await queryRunner.query(`DROP INDEX "IDX_56ac199f0cc7cd43a3800b7ca1"`);
    await queryRunner.query(`DROP INDEX "IDX_ed89ca1991d90d0c3411303d48"`);
    await queryRunner.query(`DROP INDEX "IDX_93aef228d982a87e084d43a6fb"`);
    await queryRunner.query(`DROP TABLE "affirmations"`);
    await queryRunner.query(`DROP INDEX "IDX_97672ac88f789774dd47f7c8be"`);
    await queryRunner.query(`DROP INDEX "IDX_a5a4e0571994849d6d4b868108"`);
    await queryRunner.query(`DROP TABLE "users"`);
    await queryRunner.query(`DROP TABLE "households"`);
  }
}
