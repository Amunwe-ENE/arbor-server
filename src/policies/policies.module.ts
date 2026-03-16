import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Policy } from './policy.entity';
import { PoliciesService } from './policies.service';
import { PoliciesController } from './policies.controller';
import { CedarModule } from '../cedar/cedar.module';
import { SchemaModule } from '../schema/schema.module';
import { AdminAuthModule } from '../admin-auth/admin-auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Policy]),
    forwardRef(() => CedarModule),
    forwardRef(() => SchemaModule),
    AdminAuthModule,
  ],
  controllers: [PoliciesController],
  providers: [PoliciesService],
  exports: [PoliciesService],
})
export class PoliciesModule {}
