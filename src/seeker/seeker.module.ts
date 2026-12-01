import { Module } from '@nestjs/common';
import { ResourcesModule } from '../resources.module';
import { SeekerPropertyController, SeekerPropertyTypeController, ProfileController, SeekerInquiryController } from './seeker.controller';

@Module({
  imports: [ResourcesModule],
  controllers: [SeekerPropertyController, SeekerPropertyTypeController, ProfileController, SeekerInquiryController],
})
export class SeekerModule {}
