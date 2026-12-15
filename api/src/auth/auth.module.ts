import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RolesGuard } from './roles.guard';

const secret = process.env.JWT_SECRET;
if (!secret) throw new Error('JWT_SECRET is not set (see .env.example)');

@Module({
  imports: [JwtModule.register({ global: true, secret, signOptions: { expiresIn: '1d' } })],
  controllers: [AuthController],
  providers: [
  AuthService,
  { provide: APP_GUARD, useClass: JwtAuthGuard },
  { provide: APP_GUARD, useClass: RolesGuard },
],
})
export class AuthModule {}