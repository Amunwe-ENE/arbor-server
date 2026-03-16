import { Module } from '@nestjs/common';
import { KeyService } from './key.service';
import { SigningService } from './signing.service';
import { JwksController } from './jwks.controller';

@Module({
  controllers: [JwksController],
  providers: [KeyService, SigningService],
  exports: [KeyService, SigningService],
})
export class SigningModule {}
