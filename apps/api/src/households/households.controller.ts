import { Controller, Get } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { HouseholdMember } from '@sage/shared';
import { DataSource } from 'typeorm';
import type { AuthUser } from '../auth/auth-user.js';
import { CurrentUser } from '../auth/decorators.js';
import { User } from '../users/user.entity.js';

@Controller('household')
export class HouseholdsController {
  constructor(@InjectDataSource() private readonly db: DataSource) {}

  /** Everyone in your household. */
  @Get('members')
  async members(@CurrentUser() user: AuthUser): Promise<HouseholdMember[]> {
    const users = await this.db.getRepository(User).find({
      where: { householdId: user.householdId },
      order: { createdAt: 'ASC' },
    });
    return users.map((u) => ({
      id: u.id,
      displayName: u.displayName,
      email: u.email,
      householdRole: u.householdRole,
      serverRole: u.serverRole,
      kind: u.kind,
      totpEnabled: !!u.totpSecret,
      createdAt: u.createdAt.toISOString(),
    }));
  }
}
