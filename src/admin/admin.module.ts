import { Module } from '@nestjs/common';
import { ResourcesModule } from '../resources.module';
import { AdminPropertyController, AdminPropertyTypeController, AgentController, AdminInquiryController } from './admin.controller';

@Module({
  imports: [ResourcesModule],
  controllers: [AdminPropertyController, AdminPropertyTypeController, AgentController, AdminInquiryController],
})
export class AdminModule {}
