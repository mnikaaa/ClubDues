import { PrismaModule } from './prisma/prisma.module';
import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ClubsModule } from './clubs/clubs.module';
import { MembershipsModule } from './memberships/memberships.module';
import { PaymentsModule } from './payments/payments.module';
import { DuesPeriodsModule } from './dues-periods/dues-periods.module';
import { AuthModule } from './auth/auth.module';

@Module({
  imports: [PrismaModule, ClubsModule, MembershipsModule, PaymentsModule, DuesPeriodsModule, AuthModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
