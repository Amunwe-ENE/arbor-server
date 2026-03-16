import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CedarSchema } from './schema.entity';
import { SchemaService } from './schema.service';
import { SchemaController } from './schema.controller';
import { AdminAuthModule } from '../admin-auth/admin-auth.module';
import { CedarModule } from '../cedar/cedar.module';

@Module({
  imports: [TypeOrmModule.forFeature([CedarSchema]), AdminAuthModule, forwardRef(() => CedarModule)],
  controllers: [SchemaController],
  providers: [SchemaService],
  exports: [SchemaService],
})
export class SchemaModule {}
