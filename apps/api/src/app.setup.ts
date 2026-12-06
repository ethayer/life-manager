import {
  type INestApplication,
  StandardSchemaValidationPipe,
} from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';

/** Shared by main.ts and the tests, so both run the same app. */
export function configureApp(app: INestApplication) {
  app.setGlobalPrefix('api');
  app.use(cookieParser());
  app.useGlobalPipes(new StandardSchemaValidationPipe({ transform: true }));
  // Nginx Proxy Manager terminates HTTPS; trust its X-Forwarded-Proto.
  (app as NestExpressApplication).set('trust proxy', 1);
  return app;
}
