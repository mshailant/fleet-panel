import { Module }      from '@nestjs/common';
import { AuthModule }  from '../auth/auth.module';
import { SshGateway }  from './ssh.gateway';

@Module({
  imports:   [AuthModule],
  providers: [SshGateway],
})
export class SshModule {}
