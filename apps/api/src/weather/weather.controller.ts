import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import {
  canEditPhrases,
  type WeatherPlace,
  type WeatherPlaceUpdate,
  weatherPlaceUpdateSchema,
  type WeatherView,
} from '@sage/shared';
import type { AuthUser } from '../auth/auth-user.js';
import { CurrentUser } from '../auth/decorators.js';
import { WeatherService } from './weather.service.js';

@Controller('weather')
export class WeatherController {
  constructor(private readonly weather: WeatherService) {}

  /** What it's like outside for your household, for kind words. */
  @Get()
  view(@CurrentUser() user: AuthUser): Promise<WeatherView> {
    return this.weather.view(user.householdId);
  }

  /** Towns by name or postcode, for choosing the household's place. */
  @Get('places')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  places(
    @CurrentUser() user: AuthUser,
    @Query('q') q = '',
  ): Promise<WeatherPlace[]> {
    this.mustEdit(user);
    return this.weather.places(String(q).slice(0, 120));
  }

  /** Managers choose where the household's weather comes from. */
  @Put('place')
  setPlace(
    @CurrentUser() user: AuthUser,
    @Body({ schema: weatherPlaceUpdateSchema }) body: WeatherPlaceUpdate,
  ): Promise<WeatherView> {
    this.mustEdit(user);
    return this.weather.setPlace(user.householdId, body.place);
  }

  private mustEdit(user: AuthUser) {
    if (!canEditPhrases(user))
      throw new ForbiddenException('Only a Manager can choose the place.');
  }
}
