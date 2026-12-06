import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import {
  acceptInviteSchema,
  type CreatedInvite,
  createInviteSchema,
  type InvitePreview,
  type InviteView,
  type SessionUser,
} from '@sage/shared';
import type { Request, Response } from 'express';
import type { z } from 'zod';
import { type AuthUser, publicSessionUser } from '../auth/auth-user.js';
import { deviceLabel, setSessionCookie } from '../auth/cookies.js';
import { CurrentUser, Public } from '../auth/decorators.js';
import { SessionsService } from '../auth/sessions.service.js';
import { InvitesService } from './invites.service.js';

@Controller('invites')
export class InvitesController {
  constructor(
    private readonly invites: InvitesService,
    private readonly sessions: SessionsService,
  ) {}

  /** Permission depends on the kind, so the service checks it. */
  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @Body({ schema: createInviteSchema })
    body: z.output<typeof createInviteSchema>,
  ): Promise<CreatedInvite> {
    return this.invites.create(user, body);
  }

  @Get()
  list(@CurrentUser() user: AuthUser): Promise<InviteView[]> {
    return this.invites.list(user);
  }

  @Delete(':id')
  @HttpCode(204)
  revoke(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.invites.revoke(user, id);
  }

  @Public()
  @Get('accept/:token')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  preview(@Param('token') token: string): Promise<InvitePreview> {
    return this.invites.preview(token);
  }

  @Public()
  @Post('accept/:token')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async accept(
    @Param('token') token: string,
    @Body({ schema: acceptInviteSchema })
    body: z.output<typeof acceptInviteSchema>,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<SessionUser> {
    const sessionToken = await this.invites.accept(
      token,
      body,
      deviceLabel(req),
    );
    setSessionCookie(req, res, sessionToken);
    return publicSessionUser((await this.sessions.resolve(sessionToken))!);
  }
}
