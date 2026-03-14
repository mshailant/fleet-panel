import { Module, forwardRef } from '@nestjs/common';
import { SettingsModule }     from '../settings/settings.module';
import { ClientsModule }      from '../clients/clients.module';
import { AgentsService }      from './agents.service';
import { AgentsGateway }      from './agents.gateway';

@Module({
  imports:   [SettingsModule, forwardRef(() => ClientsModule)],
  providers: [AgentsService, AgentsGateway],
  exports:   [AgentsService],
})
export class AgentsModule {}
