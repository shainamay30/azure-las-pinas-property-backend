import { Module } from '@nestjs/common';
import { ResourcesModule } from '../resources.module';
import { SeekerPropertyController, SeekerPropertyTypeController, ProfileController, SeekerInquiryController, SeekerViewingController } from './seeker.controller';

@Module({
  imports: [ResourcesModule],
  controllers: [SeekerPropertyController, SeekerPropertyTypeController, ProfileController, SeekerInquiryController, SeekerViewingController],
})
export class SeekerModule {}
