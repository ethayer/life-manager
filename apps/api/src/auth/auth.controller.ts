import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { InjectDataSource } from '@nestjs/typeorm';
import {
  type SessionUser,
  signInRequestSchema,
  type SignInRequest,
} from '@sage/shared';
import type { Request, Response } from 'express';
import { DataSource } from 'typeorm';
import { User } from '../users/user.entity.js';
import { type AuthUser, publicSessionUser } from './auth-user.js';
import {
  clearSessionCookie,
  deviceLabel,
  setSessionCookie,
} from './cookies.js';
import { CurrentUser, Public } from './decorators.js';
import { verifyPassword } from './password.js';
import { SessionsService } from './sessions.service.js';

@Controller('auth')
export class AuthController {
  constructor(
    @InjectDataSource() private readonly db: DataSource,
    private readonly sessions: SessionsService,
  ) {}

  @Public()
  @Post('sign-in')
  @HttpCode(200)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async signIn(
    @Body({ schema: signInRequestSchema }) body: SignInRequest,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<SessionUser> {
    const user = await this.db
      .getRepository(User)
      .findOneBy({ email: body.email });
    const ok = await verifyPassword(body.password, user?.passwordHash ?? null);
    if (!user || !ok) {
      throw new UnauthorizedException('That email and password don’t match.');
    }
    const token = await this.sessions.create(user.id, deviceLabel(req));
    setSessionCookie(req, res, token);
    const signedIn = await this.sessions.resolve(token);
    return publicSessionUser(signedIn!);
  }

  @Post('sign-out')
  @HttpCode(204)
  async signOut(
    @CurrentUser() user: AuthUser,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    await this.sessions.revoke(user.sessionId);
    clearSessionCookie(req, res);
  }

  @Get('me')
  me(@CurrentUser() user: AuthUser): SessionUser {
    return publicSessionUser(user);
  }
}
