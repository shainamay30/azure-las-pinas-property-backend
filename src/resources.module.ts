import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { entities } from './entities';
import { AgentService, InquiryService, ProfileService, PropertyService, PropertyTypeService } from './resources.service';
import { ViewingsService } from './viewings.service';

const services = [AgentService, InquiryService, ProfileService, PropertyService, PropertyTypeService, ViewingsService];

@Module({
  imports: [TypeOrmModule.forFeature(entities)],
  providers: services,
  exports: services,
})
export class ResourcesModule {}
