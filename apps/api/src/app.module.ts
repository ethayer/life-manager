import { Module } from '@nestjs/common';
import { ServeStaticModule } from '@nestjs/serve-static';
import { TypeOrmModule } from '@nestjs/typeorm';
import { config, hasWebBuild } from './config.js';
import { dataSourceOptions } from './database/data-source.js';
import { EventsModule } from './events/events.module.js';
import { HealthController } from './health/health.controller.js';

// In production the API also serves the built web app from the same origin,
// so there is no CORS and only one host behind the proxy.
const webApp = hasWebBuild()
  ? [
      ServeStaticModule.forRoot({
        rootPath: config.webDistDir,
        exclude: ['/api/{*path}'],
      }),
    ]
  : [];

@Module({
  imports: [TypeOrmModule.forRoot(dataSourceOptions), EventsModule, ...webApp],
  controllers: [HealthController],
})
export class AppModule {}
