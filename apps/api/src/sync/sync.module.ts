import { Module } from '@nestjs/common';
import { PhraseDefaultsService } from '../affirmations/phrase-defaults.service.js';
import { SyncController } from './sync.controller.js';
import { SyncService } from './sync.service.js';

@Module({
  controllers: [SyncController],
  providers: [SyncService, PhraseDefaultsService],
})
export class SyncModule {}
