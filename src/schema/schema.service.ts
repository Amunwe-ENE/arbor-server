import { Injectable, Logger, OnModuleInit, BadRequestException, Inject, forwardRef } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CedarSchema } from './schema.entity';
import { UpdateSchemaDto } from './dto/update-schema.dto';
import { CedarService } from '../cedar/cedar.service';

@Injectable()
export class SchemaService implements OnModuleInit {
  private readonly logger = new Logger(SchemaService.name);
  private cachedSchema = '';

  constructor(
    @InjectRepository(CedarSchema)
    private readonly schemaRepo: Repository<CedarSchema>,
    @Inject(forwardRef(() => CedarService))
    private readonly cedarService: CedarService,
  ) {}

  async onModuleInit() {
    await this.reloadCache();
  }

  async get(): Promise<CedarSchema | null> {
    const rows = await this.schemaRepo.find();
    return rows[0] ?? null;
  }

  async update(dto: UpdateSchemaDto): Promise<CedarSchema> {
    const parseResult = this.cedarService.checkParseSchema(dto.schemaText);
    if (!parseResult.valid) {
      throw new BadRequestException({
        message: 'Invalid Cedar schema',
        errors: parseResult.errors,
      });
    }

    let schema = await this.get();

    if (schema) {
      schema.schemaText = dto.schemaText;
      schema.updatedBy = dto.updatedBy ?? '';
    } else {
      schema = this.schemaRepo.create({
        schemaText: dto.schemaText,
        updatedBy: dto.updatedBy ?? '',
      });
    }

    const saved = await this.schemaRepo.save(schema);
    await this.reloadCache();
    return saved;
  }

  getCachedSchema(): string {
    return this.cachedSchema;
  }

  async reloadCache(): Promise<void> {
    const schema = await this.get();
    this.cachedSchema = schema?.schemaText ?? '';
    this.logger.log(
      `Schema cache reloaded: ${this.cachedSchema ? 'schema loaded' : 'no schema'}`,
    );
  }
}
