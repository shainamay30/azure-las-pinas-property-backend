import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AccessGuard, AuthController, AuthService } from './auth';
import { databaseOptions } from './database';
import { Agent, Inquiry, Property, PropertyType, User } from './entities';
import { AgentController, InquiryController, ProfileController, PropertyController, PropertyTypeController } from './resources.controller';
import { AgentService, InquiryService, ProfileService, PropertyService, PropertyTypeService } from './resources.service';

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
  imports: [TypeOrmModule.forFeature([User])],
  controllers: [ProfileController],
  providers: [ProfileService],
})
class ProfileModule {}

@Module({
  imports: [TypeOrmModule.forFeature([Property])],
  controllers: [PropertyController],
  providers: [PropertyService],
})
class PropertiesModule {}

@Module({
  imports: [TypeOrmModule.forFeature([PropertyType])],
  controllers: [PropertyTypeController],
  providers: [PropertyTypeService],
})
class PropertyTypesModule {}

@Module({
  imports: [TypeOrmModule.forFeature([Agent])],
  controllers: [AgentController],
  providers: [AgentService],
})
class AgentsModule {}

@Module({
  imports: [TypeOrmModule.forFeature([Inquiry])],
  controllers: [InquiryController],
  providers: [InquiryService],
})
class InquiriesModule {}

@Module({
  imports: [
    TypeOrmModule.forRoot({ ...databaseOptions, retryAttempts: 2 }),
    TypeOrmModule.forFeature([User]),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 120 }]),
    AuthModule,
    ProfileModule,
    PropertiesModule,
    PropertyTypesModule,
    AgentsModule,
    InquiriesModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: AccessGuard },
  ],
})
export class AppModule {}

