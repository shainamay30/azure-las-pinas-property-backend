import { Module } from '@nestjs/common';
import { ResourcesModule } from '../resources.module';
import { AgentWorkspaceController } from './agent.controller';

@Module({
  imports: [ResourcesModule],
  controllers: [AgentWorkspaceController],
})
export class AgentModule {}
