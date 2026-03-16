import { Module } from '@nestjs/common';
import { CedarService } from './cedar.service';

@Module({
  providers: [CedarService],
  exports: [CedarService],
})
export class CedarModule {}
