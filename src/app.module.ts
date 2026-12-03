import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AccessGuard, AuthController, AuthService } from './auth';
import { databaseOptions } from './database';
import { User } from './entities';
import { AdminModule } from './admin/admin.module';
import { AgentModule } from './agent/agent.module';
import { SeekerModule } from './seeker/seeker.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([User]),
    JwtModule.registerAsync({ global: true, useFactory: () => {
      const secret = process.env.JWT_SECRET;
      if (!secret || Buffer.byteLength(secret) < 32) throw new Error('JWT_SECRET must contain at least 32 bytes.');
      return {
        secret,
        signOptions: { algorithm: 'HS256', expiresIn: '1h', issuer: 'property-listing-api', audience: 'property-listing-client' },
        verifyOptions: { algorithms: ['HS256'], issuer: 'property-listing-api', audience: 'property-listing-client' },
      };
    } }),
  ],
  controllers: [AuthController],
  providers: [AuthService],
})
class AuthModule {}

@Module({
  imports: [
    TypeOrmModule.forRoot({ ...databaseOptions, retryAttempts: 2 }),
    TypeOrmModule.forFeature([User]),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 120 }]),
    AuthModule,
    AdminModule,
    AgentModule,
    SeekerModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: AccessGuard },
  ],
})
export class AppModule {}
