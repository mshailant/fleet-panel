import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from './database/database.module';
import { CryptoModule } from './crypto/crypto.module';
import { AuthModule } from './auth/auth.module';
import { ClientsModule } from './clients/clients.module';
import { SettingsModule } from './settings/settings.module';
import { SshModule } from './ssh/ssh.module';
import { AgentsModule } from './agents/agents.module';
import { UsersModule } from './users/users.module';
import { CompaniesModule } from './companies/companies.module';
import { VersionsModule } from './versions/versions.module';

@Module({
  controllers: [AppController],
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    DatabaseModule,
    CryptoModule,
    AuthModule,
    ClientsModule,
    SettingsModule,
    SshModule,
    AgentsModule,
    UsersModule,
    VersionsModule,
    CompaniesModule,
  ],
})
export class AppModule { }
