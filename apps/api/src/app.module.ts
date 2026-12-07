import { Module } from '@nestjs/common';
import { ServeStaticModule } from '@nestjs/serve-static';
import { ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AffirmationsModule } from './affirmations/affirmations.module.js';
import { AuthModule } from './auth/auth.module.js';
import { config, hasWebBuild } from './config.js';
import { dataSourceOptions } from './database/data-source.js';
import { EventsModule } from './events/events.module.js';
import { HealthController } from './health/health.controller.js';
import { HouseholdsModule } from './households/households.module.js';
import { InvitesModule } from './invites/invites.module.js';
import { MailModule } from './mail/mail.module.js';
import { ServerModule } from './server-settings/server.module.js';
import { SetupModule } from './setup/setup.module.js';
import { SyncModule } from './sync/sync.module.js';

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
  imports: [
    TypeOrmModule.forRoot(dataSourceOptions),
    // Limits are set per route with @Throttle (sign-in and setup).
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
    MailModule,
    AuthModule,
    ServerModule,
    SetupModule,
    AffirmationsModule,
    SyncModule,
    HouseholdsModule,
    InvitesModule,
    EventsModule,
    ...webApp,
  ],
  controllers: [HealthController],
})
export class AppModule {}
