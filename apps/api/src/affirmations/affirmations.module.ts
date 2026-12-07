import { Module } from '@nestjs/common';
import { AffirmationsController } from './affirmations.controller.js';

@Module({ controllers: [AffirmationsController] })
export class AffirmationsModule {}
