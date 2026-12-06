import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import {
  type SessionUser,
  type SetupStatus,
  setupRequestSchema,
} from '@sage/shared';
import type { Request, Response } from 'express';
import type { z } from 'zod';
import { publicSessionUser } from '../auth/auth-user.js';
import { deviceLabel, setSessionCookie } from '../auth/cookies.js';
import { Public } from '../auth/decorators.js';
import { SessionsService } from '../auth/sessions.service.js';
import { SetupService } from './setup.service.js';

@Controller('setup')
@Public()
export class SetupController {
  constructor(
    private readonly setup: SetupService,
    private readonly sessions: SessionsService,
  ) {}

  @Get()
  async status(): Promise<SetupStatus> {
    return { needsSetup: await this.setup.needsSetup() };
  }

  @Post()
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async run(
    @Body({ schema: setupRequestSchema })
    body: z.output<typeof setupRequestSchema>,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<SessionUser> {
    const token = await this.setup.run(body, deviceLabel(req));
    setSessionCookie(req, res, token);
    return publicSessionUser((await this.sessions.resolve(token))!);
  }
}
