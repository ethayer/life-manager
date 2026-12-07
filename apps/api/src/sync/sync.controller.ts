import {
  Body,
  Controller,
  DefaultValuePipe,
  Get,
  HttpCode,
  ParseIntPipe,
  Post,
  Query,
} from '@nestjs/common';
import {
  type PullResult,
  type PushRequest,
  pushRequestSchema,
  type PushResult,
} from '@sage/shared';
import type { AuthUser } from '../auth/auth-user.js';
import { CurrentUser } from '../auth/decorators.js';
import { SyncService } from './sync.service.js';

@Controller('sync')
export class SyncController {
  constructor(private readonly sync: SyncService) {}

  /** Rows changed since `since`; 0 for everything. */
  @Get()
  pull(
    @CurrentUser() user: AuthUser,
    @Query('since', new DefaultValuePipe(0), ParseIntPipe) since: number,
  ): Promise<PullResult> {
    return this.sync.pull(user, since);
  }

  @Post()
  @HttpCode(200)
  push(
    @CurrentUser() user: AuthUser,
    @Body({ schema: pushRequestSchema }) body: PushRequest,
  ): Promise<PushResult> {
    SyncService.assertSameOrder(body.ops);
    return this.sync.push(user, body.ops);
  }
}
