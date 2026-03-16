import { Controller, Get, Put, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiSecurity } from '@nestjs/swagger';
import { SchemaService } from './schema.service';
import { UpdateSchemaDto } from './dto/update-schema.dto';
import { AdminAuthGuard } from '../admin-auth/admin-auth.guard';

@ApiTags('schema')
@ApiSecurity('admin-api-key')
@Controller('schema')
@UseGuards(AdminAuthGuard)
export class SchemaController {
  constructor(private readonly schemaService: SchemaService) {}

  @Get()
  async get() {
    const schema = await this.schemaService.get();
    return schema ?? { schemaText: '', updatedBy: '', updatedAt: null };
  }

  @Put()
  update(@Body() dto: UpdateSchemaDto) {
    return this.schemaService.update(dto);
  }
}
