import { Module } from '@nestjs/common';
import { ResourcesModule } from '../resources.module';
import { AdminPropertyController, AdminPropertyTypeController, AgentController } from './admin.controller';

@Module({
  imports: [ResourcesModule],
  controllers: [AdminPropertyController, AdminPropertyTypeController, AgentController],
})
export class AdminModule {}
