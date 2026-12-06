import { Controller, Get } from '@nestjs/common';
import { Public } from '../auth/decorators.js';
import { InjectDataSource } from '@nestjs/typeorm';
import type { HealthStatus } from '@sage/shared';
import { DataSource } from 'typeorm';
import { config } from '../config.js';

@Public()
@Controller('health')
export class HealthController {
  constructor(@InjectDataSource() private readonly db: DataSource) {}

  @Get()
  async check(): Promise<HealthStatus> {
    let database: HealthStatus['database'] = 'ok';
    try {
      await this.db.query('SELECT 1');
    } catch {
      database = 'error';
    }
    return {
      status: 'ok',
      version: config.version,
      database,
      time: new Date().toISOString(),
    };
  }
}
