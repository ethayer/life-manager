import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CategoriesWithoutColor1796611265635 implements MigrationInterface {
  name = 'CategoriesWithoutColor1796611265635';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_d67e0d56d374ba24194bebbab8"`);
    await queryRunner.query(`DROP INDEX "IDX_19d3a3ec0d45f4cf9ad8935fdf"`);
    await queryRunner.query(`DROP INDEX "IDX_d94d89c9ec19bc4470e3368c90"`);
    await queryRunner.query(`DROP INDEX "IDX_9dce028e1d9addcde15b83a8bf"`);
    await queryRunner.query(`DROP INDEX "IDX_055dfbbfb9d8203956e24df5bd"`);
    await queryRunner.query(`DROP INDEX "IDX_e0470a4ecf67fff60d1c22feef"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_tasks" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "version" integer NOT NULL DEFAULT (1), "owner_user_id" varchar, "deleted_at" datetime, "cold_stored_at" datetime, "assignee_user_id" varchar, "category_id" varchar NOT NULL, "goal_id" varchar, "title" varchar(300) NOT NULL, "notes" text, "priority" varchar CHECK( "priority" IN ('high','medium','low') ) NOT NULL DEFAULT ('medium'), "due_date" date, "due_time" varchar(5), "status" varchar CHECK( "status" IN ('open','done','onHold') ) NOT NULL DEFAULT ('open'), "hold_until" datetime, "repeat_mode" varchar CHECK( "repeat_mode" IN ('none','schedule','interval') ) NOT NULL DEFAULT ('none'), "repeat_rule" varchar(500), "repeat_every" integer, "repeat_unit" varchar CHECK( "repeat_unit" IN ('day','week','month','year') ), "completed_at" datetime, "sort_order" integer NOT NULL DEFAULT (0), CONSTRAINT "FK_19d3a3ec0d45f4cf9ad8935fdfe" FOREIGN KEY ("goal_id") REFERENCES "goals" ("id") ON DELETE SET NULL ON UPDATE NO ACTION, CONSTRAINT "FK_9dce028e1d9addcde15b83a8bf2" FOREIGN KEY ("assignee_user_id") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE NO ACTION, CONSTRAINT "FK_055dfbbfb9d8203956e24df5bda" FOREIGN KEY ("owner_user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_e0470a4ecf67fff60d1c22feefe" FOREIGN KEY ("household_id") REFERENCES "households" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_tasks"("id", "created_at", "updated_at", "household_id", "version", "owner_user_id", "deleted_at", "cold_stored_at", "assignee_user_id", "category_id", "goal_id", "title", "notes", "priority", "due_date", "due_time", "status", "hold_until", "repeat_mode", "repeat_rule", "repeat_every", "repeat_unit", "completed_at", "sort_order") SELECT "id", "created_at", "updated_at", "household_id", "version", "owner_user_id", "deleted_at", "cold_stored_at", "assignee_user_id", "category_id", "goal_id", "title", "notes", "priority", "due_date", "due_time", "status", "hold_until", "repeat_mode", "repeat_rule", "repeat_every", "repeat_unit", "completed_at", "sort_order" FROM "tasks"`,
    );
    await queryRunner.query(`DROP TABLE "tasks"`);
    await queryRunner.query(`ALTER TABLE "temporary_tasks" RENAME TO "tasks"`);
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
    await queryRunner.query(`DROP INDEX "IDX_796a3b7837b37e19a06c964b7e"`);
    await queryRunner.query(`DROP INDEX "IDX_e81097d72953140f474bbc894e"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_categories" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "version" integer NOT NULL DEFAULT (1), "owner_user_id" varchar, "deleted_at" datetime, "cold_stored_at" datetime, "name" varchar(80) NOT NULL, "icon" varchar(64) NOT NULL, "sort_order" integer NOT NULL DEFAULT (0), CONSTRAINT "FK_796a3b7837b37e19a06c964b7eb" FOREIGN KEY ("owner_user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_e81097d72953140f474bbc894e5" FOREIGN KEY ("household_id") REFERENCES "households" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_categories"("id", "created_at", "updated_at", "household_id", "version", "owner_user_id", "deleted_at", "cold_stored_at", "name", "icon", "sort_order") SELECT "id", "created_at", "updated_at", "household_id", "version", "owner_user_id", "deleted_at", "cold_stored_at", "name", "icon", "sort_order" FROM "categories"`,
    );
    await queryRunner.query(`DROP TABLE "categories"`);
    await queryRunner.query(
      `ALTER TABLE "temporary_categories" RENAME TO "categories"`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_796a3b7837b37e19a06c964b7e" ON "categories" ("owner_user_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_e81097d72953140f474bbc894e" ON "categories" ("household_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_d67e0d56d374ba24194bebbab8"`);
    await queryRunner.query(`DROP INDEX "IDX_19d3a3ec0d45f4cf9ad8935fdf"`);
    await queryRunner.query(`DROP INDEX "IDX_d94d89c9ec19bc4470e3368c90"`);
    await queryRunner.query(`DROP INDEX "IDX_9dce028e1d9addcde15b83a8bf"`);
    await queryRunner.query(`DROP INDEX "IDX_055dfbbfb9d8203956e24df5bd"`);
    await queryRunner.query(`DROP INDEX "IDX_e0470a4ecf67fff60d1c22feef"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_tasks" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "version" integer NOT NULL DEFAULT (1), "owner_user_id" varchar, "deleted_at" datetime, "cold_stored_at" datetime, "assignee_user_id" varchar, "category_id" varchar NOT NULL, "goal_id" varchar, "title" varchar(300) NOT NULL, "notes" text, "priority" varchar CHECK( "priority" IN ('high','medium','low') ) NOT NULL DEFAULT ('medium'), "due_date" date, "due_time" varchar(5), "status" varchar CHECK( "status" IN ('open','done','onHold') ) NOT NULL DEFAULT ('open'), "hold_until" datetime, "repeat_mode" varchar CHECK( "repeat_mode" IN ('none','schedule','interval') ) NOT NULL DEFAULT ('none'), "repeat_rule" varchar(500), "repeat_every" integer, "repeat_unit" varchar CHECK( "repeat_unit" IN ('day','week','month','year') ), "completed_at" datetime, "sort_order" integer NOT NULL DEFAULT (0), CONSTRAINT "FK_19d3a3ec0d45f4cf9ad8935fdfe" FOREIGN KEY ("goal_id") REFERENCES "goals" ("id") ON DELETE SET NULL ON UPDATE NO ACTION, CONSTRAINT "FK_9dce028e1d9addcde15b83a8bf2" FOREIGN KEY ("assignee_user_id") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE NO ACTION, CONSTRAINT "FK_055dfbbfb9d8203956e24df5bda" FOREIGN KEY ("owner_user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_e0470a4ecf67fff60d1c22feefe" FOREIGN KEY ("household_id") REFERENCES "households" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_d94d89c9ec19bc4470e3368c905" FOREIGN KEY ("category_id") REFERENCES "categories" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_tasks"("id", "created_at", "updated_at", "household_id", "version", "owner_user_id", "deleted_at", "cold_stored_at", "assignee_user_id", "category_id", "goal_id", "title", "notes", "priority", "due_date", "due_time", "status", "hold_until", "repeat_mode", "repeat_rule", "repeat_every", "repeat_unit", "completed_at", "sort_order") SELECT "id", "created_at", "updated_at", "household_id", "version", "owner_user_id", "deleted_at", "cold_stored_at", "assignee_user_id", "category_id", "goal_id", "title", "notes", "priority", "due_date", "due_time", "status", "hold_until", "repeat_mode", "repeat_rule", "repeat_every", "repeat_unit", "completed_at", "sort_order" FROM "tasks"`,
    );
    await queryRunner.query(`DROP TABLE "tasks"`);
    await queryRunner.query(`ALTER TABLE "temporary_tasks" RENAME TO "tasks"`);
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
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_e0470a4ecf67fff60d1c22feef"`);
    await queryRunner.query(`DROP INDEX "IDX_055dfbbfb9d8203956e24df5bd"`);
    await queryRunner.query(`DROP INDEX "IDX_9dce028e1d9addcde15b83a8bf"`);
    await queryRunner.query(`DROP INDEX "IDX_d94d89c9ec19bc4470e3368c90"`);
    await queryRunner.query(`DROP INDEX "IDX_19d3a3ec0d45f4cf9ad8935fdf"`);
    await queryRunner.query(`DROP INDEX "IDX_d67e0d56d374ba24194bebbab8"`);
    await queryRunner.query(`ALTER TABLE "tasks" RENAME TO "temporary_tasks"`);
    await queryRunner.query(
      `CREATE TABLE "tasks" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "version" integer NOT NULL DEFAULT (1), "owner_user_id" varchar, "deleted_at" datetime, "cold_stored_at" datetime, "assignee_user_id" varchar, "category_id" varchar NOT NULL, "goal_id" varchar, "title" varchar(300) NOT NULL, "notes" text, "priority" varchar CHECK( "priority" IN ('high','medium','low') ) NOT NULL DEFAULT ('medium'), "due_date" date, "due_time" varchar(5), "status" varchar CHECK( "status" IN ('open','done','onHold') ) NOT NULL DEFAULT ('open'), "hold_until" datetime, "repeat_mode" varchar CHECK( "repeat_mode" IN ('none','schedule','interval') ) NOT NULL DEFAULT ('none'), "repeat_rule" varchar(500), "repeat_every" integer, "repeat_unit" varchar CHECK( "repeat_unit" IN ('day','week','month','year') ), "completed_at" datetime, "sort_order" integer NOT NULL DEFAULT (0), CONSTRAINT "FK_19d3a3ec0d45f4cf9ad8935fdfe" FOREIGN KEY ("goal_id") REFERENCES "goals" ("id") ON DELETE SET NULL ON UPDATE NO ACTION, CONSTRAINT "FK_9dce028e1d9addcde15b83a8bf2" FOREIGN KEY ("assignee_user_id") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE NO ACTION, CONSTRAINT "FK_055dfbbfb9d8203956e24df5bda" FOREIGN KEY ("owner_user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_e0470a4ecf67fff60d1c22feefe" FOREIGN KEY ("household_id") REFERENCES "households" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "tasks"("id", "created_at", "updated_at", "household_id", "version", "owner_user_id", "deleted_at", "cold_stored_at", "assignee_user_id", "category_id", "goal_id", "title", "notes", "priority", "due_date", "due_time", "status", "hold_until", "repeat_mode", "repeat_rule", "repeat_every", "repeat_unit", "completed_at", "sort_order") SELECT "id", "created_at", "updated_at", "household_id", "version", "owner_user_id", "deleted_at", "cold_stored_at", "assignee_user_id", "category_id", "goal_id", "title", "notes", "priority", "due_date", "due_time", "status", "hold_until", "repeat_mode", "repeat_rule", "repeat_every", "repeat_unit", "completed_at", "sort_order" FROM "temporary_tasks"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_tasks"`);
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
    await queryRunner.query(`DROP INDEX "IDX_e81097d72953140f474bbc894e"`);
    await queryRunner.query(`DROP INDEX "IDX_796a3b7837b37e19a06c964b7e"`);
    await queryRunner.query(
      `ALTER TABLE "categories" RENAME TO "temporary_categories"`,
    );
    await queryRunner.query(
      `CREATE TABLE "categories" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "version" integer NOT NULL DEFAULT (1), "owner_user_id" varchar, "deleted_at" datetime, "cold_stored_at" datetime, "name" varchar(80) NOT NULL, "icon" varchar(64) NOT NULL, "color" varchar(9) NOT NULL, "sort_order" integer NOT NULL DEFAULT (0), CONSTRAINT "FK_796a3b7837b37e19a06c964b7eb" FOREIGN KEY ("owner_user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_e81097d72953140f474bbc894e5" FOREIGN KEY ("household_id") REFERENCES "households" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "categories"("id", "created_at", "updated_at", "household_id", "version", "owner_user_id", "deleted_at", "cold_stored_at", "name", "icon", "sort_order") SELECT "id", "created_at", "updated_at", "household_id", "version", "owner_user_id", "deleted_at", "cold_stored_at", "name", "icon", "sort_order" FROM "temporary_categories"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_categories"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_e81097d72953140f474bbc894e" ON "categories" ("household_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_796a3b7837b37e19a06c964b7e" ON "categories" ("owner_user_id") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_e0470a4ecf67fff60d1c22feef"`);
    await queryRunner.query(`DROP INDEX "IDX_055dfbbfb9d8203956e24df5bd"`);
    await queryRunner.query(`DROP INDEX "IDX_9dce028e1d9addcde15b83a8bf"`);
    await queryRunner.query(`DROP INDEX "IDX_d94d89c9ec19bc4470e3368c90"`);
    await queryRunner.query(`DROP INDEX "IDX_19d3a3ec0d45f4cf9ad8935fdf"`);
    await queryRunner.query(`DROP INDEX "IDX_d67e0d56d374ba24194bebbab8"`);
    await queryRunner.query(`ALTER TABLE "tasks" RENAME TO "temporary_tasks"`);
    await queryRunner.query(
      `CREATE TABLE "tasks" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "version" integer NOT NULL DEFAULT (1), "owner_user_id" varchar, "deleted_at" datetime, "cold_stored_at" datetime, "assignee_user_id" varchar, "category_id" varchar NOT NULL, "goal_id" varchar, "title" varchar(300) NOT NULL, "notes" text, "priority" varchar CHECK( "priority" IN ('high','medium','low') ) NOT NULL DEFAULT ('medium'), "due_date" date, "due_time" varchar(5), "status" varchar CHECK( "status" IN ('open','done','onHold') ) NOT NULL DEFAULT ('open'), "hold_until" datetime, "repeat_mode" varchar CHECK( "repeat_mode" IN ('none','schedule','interval') ) NOT NULL DEFAULT ('none'), "repeat_rule" varchar(500), "repeat_every" integer, "repeat_unit" varchar CHECK( "repeat_unit" IN ('day','week','month','year') ), "completed_at" datetime, "sort_order" integer NOT NULL DEFAULT (0), CONSTRAINT "FK_19d3a3ec0d45f4cf9ad8935fdfe" FOREIGN KEY ("goal_id") REFERENCES "goals" ("id") ON DELETE SET NULL ON UPDATE NO ACTION, CONSTRAINT "FK_d94d89c9ec19bc4470e3368c905" FOREIGN KEY ("category_id") REFERENCES "categories" ("id") ON DELETE RESTRICT ON UPDATE NO ACTION, CONSTRAINT "FK_9dce028e1d9addcde15b83a8bf2" FOREIGN KEY ("assignee_user_id") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE NO ACTION, CONSTRAINT "FK_055dfbbfb9d8203956e24df5bda" FOREIGN KEY ("owner_user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_e0470a4ecf67fff60d1c22feefe" FOREIGN KEY ("household_id") REFERENCES "households" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "tasks"("id", "created_at", "updated_at", "household_id", "version", "owner_user_id", "deleted_at", "cold_stored_at", "assignee_user_id", "category_id", "goal_id", "title", "notes", "priority", "due_date", "due_time", "status", "hold_until", "repeat_mode", "repeat_rule", "repeat_every", "repeat_unit", "completed_at", "sort_order") SELECT "id", "created_at", "updated_at", "household_id", "version", "owner_user_id", "deleted_at", "cold_stored_at", "assignee_user_id", "category_id", "goal_id", "title", "notes", "priority", "due_date", "due_time", "status", "hold_until", "repeat_mode", "repeat_rule", "repeat_every", "repeat_unit", "completed_at", "sort_order" FROM "temporary_tasks"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_tasks"`);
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
  }
}
