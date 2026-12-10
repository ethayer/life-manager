import {
  Controller,
  ForbiddenException,
  HttpCode,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { canViewAs, Permission } from '@sage/shared';
import { DataSource } from 'typeorm';
import { TwoFactorService } from '../two-factor/two-factor.service.js';
import { User } from '../users/user.entity.js';
import type { AuthUser } from './auth-user.js';
import { CurrentUser, Requires, WhileViewing } from './decorators.js';
import { SessionsService } from './sessions.service.js';

/**
 * Admins can see the app as someone else, for support: read-only, for a
 * limited time, after confirming it's them, with a line in the audit log.
 */
@Controller()
export class ViewAsController {
  constructor(
    @InjectDataSource() private readonly db: DataSource,
    private readonly sessions: SessionsService,
    private readonly twoFactor: TwoFactorService,
  ) {}

  @Post('household/members/:id/view-as')
  @Requires(Permission.HouseholdsViewAny)
  @HttpCode(204)
  async start(
    @CurrentUser() admin: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.twoFactor.requireStepUp(admin.sessionId);
    const target = await this.db.getRepository(User).findOneBy({ id });
    if (!target) throw new NotFoundException('That person isn’t here.');
    if (!canViewAs(admin, target)) {
      throw new ForbiddenException('That isn’t available to your role.');
    }
    await this.sessions.startViewing(admin.sessionId, admin.id, target.id);
  }

  /** Back to your own view. Harmless if you weren't viewing anyone. */
  @Post('auth/view-as/stop')
  @WhileViewing('allow')
  @HttpCode(204)
  async stop(@CurrentUser() user: AuthUser): Promise<void> {
    if (!user.viewedBy) return;
    await this.sessions.stopViewing(user.sessionId, user.viewedBy.id, user.id);
  }
}
