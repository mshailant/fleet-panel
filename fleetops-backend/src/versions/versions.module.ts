import { Module }      from '@nestjs/common';
import { AuthModule }  from '../auth/auth.module';
import { VersionsService }    from './versions.service';
import { VersionsController } from './versions.controller';

@Module({
  imports:     [AuthModule],
  providers:   [VersionsService],
  controllers: [VersionsController],
  exports:     [VersionsService],
})
export class VersionsModule {}
