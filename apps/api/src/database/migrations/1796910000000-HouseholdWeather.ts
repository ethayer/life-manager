import type { MigrationInterface, QueryRunner } from 'typeorm';

/** A household's place for weather, and the last reading there. */
export class HouseholdWeather1796910000000 implements MigrationInterface {
  name = 'HouseholdWeather1796910000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "households" ADD COLUMN "weather_place" text`,
    );
    await queryRunner.query(
      `ALTER TABLE "households" ADD COLUMN "weather_reading" text`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "households" DROP COLUMN "weather_reading"`,
    );
    await queryRunner.query(
      `ALTER TABLE "households" DROP COLUMN "weather_place"`,
    );
  }
}
