import { Module, forwardRef } from '@nestjs/common';
import { AuthModule }         from '../auth/auth.module';
import { AgentsModule }       from '../agents/agents.module';
import { ClientsService }     from './clients.service';
import { ClientsController }  from './clients.controller';

@Module({
  imports:     [AuthModule, forwardRef(() => AgentsModule)],
  providers:   [ClientsService],
  controllers: [ClientsController],
  exports:     [ClientsService],
})
export class ClientsModule {}
