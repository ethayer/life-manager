import type { MigrationInterface, QueryRunner } from 'typeorm';

/** The shipped defaults as they were, to mark existing copies by key. */
const DEFAULT_KEYS: Record<string, string> = {
  'Good morning': 'greeting.morning',
  'A fresh start': 'greeting.freshStart',
  'Good afternoon': 'greeting.afternoon',
  'Good evening': 'greeting.evening',
  'Still up? Go gently': 'greeting.lateNight',
  'One small step is still a step.': 'encouragement.smallStep',
  'You don’t have to do everything today.': 'encouragement.notEverything',
  'Start with the easiest thing. Momentum is kind.':
    'encouragement.easiestThing',
  'Rest is part of the work.': 'rest.partOfTheWork',
  'That’s enough for today.': 'rest.enoughForToday',
  'The list will still be here tomorrow.': 'rest.stillHereTomorrow',
  'Everything’s done. Enjoy the quiet.': 'celebration.enjoyTheQuiet',
  'Look at what you finished today.': 'celebration.lookWhatYouFinished',
  'A few things are still waiting, whenever you’re ready.':
    'reminder.stillWaiting',
  'Drink some water and take a breath.': 'reminder.water',
};

const TABLE = (buckets: string, columns: string) =>
  `CREATE TABLE "temporary_affirmations" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "household_id" varchar NOT NULL, "version" integer NOT NULL DEFAULT (1), "owner_user_id" varchar, "deleted_at" datetime, "cold_stored_at" datetime, "bucket" varchar CHECK( "bucket" IN (${buckets}) ) NOT NULL, "text" varchar(300) NOT NULL, ${columns}, CONSTRAINT "FK_93aef228d982a87e084d43a6fbc" FOREIGN KEY ("household_id") REFERENCES "households" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_ed89ca1991d90d0c3411303d483" FOREIGN KEY ("owner_user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`;

const COMMON = `"id", "created_at", "updated_at", "household_id", "version", "owner_user_id", "deleted_at", "cold_stored_at", "bucket", "text", "enabled"`;

/**
 * Affirmation rules: one conditions object instead of times of day and
 * seasons, a key back to the shipped default, two new kinds, and each
 * person's choice of how many places kind words show up.
 */
export class AffirmationRules1796870000000 implements MigrationInterface {
  name = 'AffirmationRules1796870000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await this.dropIndexes(queryRunner);
    await queryRunner.query(
      TABLE(
        `'greeting','encouragement','rest','celebration','reminder','lettingGo','welcomeBack'`,
        `"conditions" text NOT NULL DEFAULT ('{}'), "enabled" boolean NOT NULL DEFAULT (1), "default_key" varchar(64)`,
      ),
    );
    await queryRunner.query(
      `INSERT INTO "temporary_affirmations"(${COMMON}, "conditions") SELECT ${COMMON}, json_patch(CASE WHEN "times_of_day" <> '[]' THEN json_object('timesOfDay', json("times_of_day")) ELSE '{}' END, CASE WHEN "seasons" <> '[]' THEN json_object('seasons', json("seasons")) ELSE '{}' END) FROM "affirmations"`,
    );
    await this.swap(queryRunner);
    for (const [text, key] of Object.entries(DEFAULT_KEYS)) {
      await queryRunner.query(
        `UPDATE "affirmations" SET "default_key" = ? WHERE "text" = ?`,
        [key, text],
      );
    }
    await queryRunner.query(
      `ALTER TABLE "users" ADD COLUMN "affirmation_level" varchar CHECK( "affirmation_level" IN ('many','few','off') ) NOT NULL DEFAULT ('few')`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" DROP COLUMN "affirmation_level"`,
    );
    await queryRunner.query(
      `DELETE FROM "affirmations" WHERE "bucket" IN ('lettingGo','welcomeBack')`,
    );
    await this.dropIndexes(queryRunner);
    await queryRunner.query(
      TABLE(
        `'greeting','encouragement','rest','celebration','reminder'`,
        `"times_of_day" text NOT NULL DEFAULT ('[]'), "seasons" text NOT NULL DEFAULT ('[]'), "enabled" boolean NOT NULL DEFAULT (1)`,
      ),
    );
    await queryRunner.query(
      `INSERT INTO "temporary_affirmations"(${COMMON}, "times_of_day", "seasons") SELECT ${COMMON}, coalesce(json_extract("conditions", '$.timesOfDay'), '[]'), coalesce(json_extract("conditions", '$.seasons'), '[]') FROM "affirmations"`,
    );
    await this.swap(queryRunner);
  }

  private async dropIndexes(queryRunner: QueryRunner) {
    await queryRunner.query(`DROP INDEX "IDX_93aef228d982a87e084d43a6fb"`);
    await queryRunner.query(`DROP INDEX "IDX_ed89ca1991d90d0c3411303d48"`);
    await queryRunner.query(`DROP INDEX "IDX_56ac199f0cc7cd43a3800b7ca1"`);
  }

  private async swap(queryRunner: QueryRunner) {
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
  }
}
