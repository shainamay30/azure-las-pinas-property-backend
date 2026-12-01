import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Agent, Inquiry, Property, PropertyType, User } from './entities';
import { AgentService, InquiryService, ProfileService, PropertyService, PropertyTypeService } from './resources.service';

const services = [AgentService, InquiryService, ProfileService, PropertyService, PropertyTypeService];

@Module({
  imports: [TypeOrmModule.forFeature([Agent, Inquiry, Property, PropertyType, User])],
  providers: services,
  exports: services,
})
export class ResourcesModule {}
