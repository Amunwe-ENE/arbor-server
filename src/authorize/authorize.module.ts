import { Module } from '@nestjs/common';
import { CedarModule } from '../cedar/cedar.module';
import { PoliciesModule } from '../policies/policies.module';
import { SchemaModule } from '../schema/schema.module';
import { SigningModule } from '../signing/signing.module';
import { AuditModule } from '../audit/audit.module';
import { AuthorizeService } from './authorize.service';
import { AuthorizeController } from './authorize.controller';

@Module({
  imports: [CedarModule, PoliciesModule, SchemaModule, SigningModule, AuditModule],
  controllers: [AuthorizeController],
  providers: [AuthorizeService],
})
export class AuthorizeModule {}
