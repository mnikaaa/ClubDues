import { Module } from '@nestjs/common';
import { DuesPeriodsService } from './dues-periods.service';
import { DuesPeriodsController } from './dues-periods.controller';

@Module({
  controllers: [DuesPeriodsController],
  providers: [DuesPeriodsService],
})
export class DuesPeriodsModule {}
