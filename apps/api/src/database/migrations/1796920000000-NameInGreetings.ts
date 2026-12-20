import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Starting greetings, before and after the name moved into the text. */
const GREETINGS: ReadonlyArray<[key: string, before: string, after: string]> = [
  ['greeting.morning', 'Good morning', 'Good morning, {name}'],
  ['greeting.freshStart', 'A fresh start', 'A fresh start, {name}'],
  ['greeting.afternoon', 'Good afternoon', 'Good afternoon, {name}'],
  ['greeting.evening', 'Good evening', 'Good evening, {name}'],
  ['greeting.lateNight', 'Still up? Go gently', 'Still up, {name}? Go gently'],
  [
    'greeting.takeItSlowly',
    'Morning. Take it slowly',
    'Morning, {name}. Take it slowly',
  ],
  [
    'greeting.weekend',
    'Welcome to the weekend',
    'Welcome to the weekend, {name}',
  ],
  [
    'greeting.quietWeek',
    'A quiet start to the week',
    'A quiet start to the week, {name}',
  ],
  ['greeting.helloAgain', 'Hello again', 'Hello again, {name}'],
  ['greeting.calmEvening', 'A calm evening', 'A calm evening, {name}'],
  ['greeting.brightMorning', 'A bright morning', 'A bright morning, {name}'],
];

/**
 * Today used to add ", Name" after every greeting. Now a greeting shows
 * exactly as written, and {name} marks where the name goes. Starting
 * greetings that were never edited get {name} so they read as before;
 * greetings someone wrote or edited are left exactly as they are.
 */
export class NameInGreetings1796920000000 implements MigrationInterface {
  name = 'NameInGreetings1796920000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const [key, before, after] of GREETINGS) {
      const where = `"default_key" = ? AND "text" = ?`;
      await queryRunner.query(
        `INSERT INTO "changes" ("household_id", "entity", "entity_id") SELECT "household_id", 'affirmation', "id" FROM "affirmations" WHERE ${where}`,
        [key, before],
      );
      await queryRunner.query(
        `UPDATE "affirmations" SET "text" = ?, "version" = "version" + 1, "updated_at" = datetime('now') WHERE ${where}`,
        [after, key, before],
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    for (const [key, before, after] of GREETINGS) {
      await queryRunner.query(
        `UPDATE "affirmations" SET "text" = ? WHERE "default_key" = ? AND "text" = ?`,
        [before, key, after],
      );
    }
  }
}
