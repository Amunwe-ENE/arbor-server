import {
  Injectable,
  NotFoundException,
  BadRequestException,
  OnModuleInit,
  Logger,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Policy } from './policy.entity';
import { CreatePolicyDto } from './dto/create-policy.dto';
import { UpdatePolicyDto } from './dto/update-policy.dto';
import { CedarService } from '../cedar/cedar.service';
import { SchemaService } from '../schema/schema.service';

@Injectable()
export class PoliciesService implements OnModuleInit {
  private readonly logger = new Logger(PoliciesService.name);
  private cachedPolicies = '';

  constructor(
    @InjectRepository(Policy)
    private readonly policyRepo: Repository<Policy>,
    @Inject(forwardRef(() => CedarService))
    private readonly cedarService: CedarService,
    @Inject(forwardRef(() => SchemaService))
    private readonly schemaService: SchemaService,
  ) {}

  async onModuleInit() {
    await this.reloadCache();
  }

  async findAll(filters?: {
    isActive?: boolean;
    tags?: string[];
  }): Promise<Policy[]> {
    const qb = this.policyRepo.createQueryBuilder('p');

    if (filters?.isActive !== undefined) {
      qb.andWhere('p.is_active = :isActive', { isActive: filters.isActive });
    }

    if (filters?.tags?.length) {
      qb.andWhere('p.tags @> :tags', { tags: JSON.stringify(filters.tags) });
    }

    qb.orderBy('p.created_at', 'DESC');
    return qb.getMany();
  }

  async findOne(id: string): Promise<Policy> {
    const policy = await this.policyRepo.findOneBy({ id });
    if (!policy) {
      throw new NotFoundException(`Policy ${id} not found`);
    }
    return policy;
  }

  async create(dto: CreatePolicyDto): Promise<Policy> {
    await this.validatePolicyText(dto.policyText);

    const policy = this.policyRepo.create({
      name: dto.name,
      description: dto.description ?? '',
      policyText: dto.policyText,
      isActive: dto.isActive ?? true,
      tags: dto.tags ?? [],
      createdBy: dto.createdBy ?? '',
    });

    const saved = await this.policyRepo.save(policy);
    await this.reloadCache();
    return saved;
  }

  async update(id: string, dto: UpdatePolicyDto): Promise<Policy> {
    const policy = await this.findOne(id);

    if (dto.policyText !== undefined) {
      await this.validatePolicyText(dto.policyText);
    }

    if (dto.name !== undefined) policy.name = dto.name;
    if (dto.description !== undefined) policy.description = dto.description;
    if (dto.policyText !== undefined) policy.policyText = dto.policyText;
    if (dto.isActive !== undefined) policy.isActive = dto.isActive;
    if (dto.tags !== undefined) policy.tags = dto.tags;

    const saved = await this.policyRepo.save(policy);
    await this.reloadCache();
    return saved;
  }

  async toggle(id: string, isActive: boolean): Promise<Policy> {
    const policy = await this.findOne(id);
    policy.isActive = isActive;
    const saved = await this.policyRepo.save(policy);
    await this.reloadCache();
    return saved;
  }

  async remove(id: string): Promise<void> {
    const policy = await this.findOne(id);
    await this.policyRepo.remove(policy);
    await this.reloadCache();
  }

  async validate(policyText: string) {
    const schema = this.schemaService.getCachedSchema();
    return this.cedarService.validatePolicy(policyText, schema || undefined);
  }

  getCachedPolicies(): string {
    return this.cachedPolicies;
  }

  async reloadCache(): Promise<void> {
    const activePolicies = await this.policyRepo.findBy({ isActive: true });
    this.cachedPolicies = activePolicies
      .map((p) => p.policyText)
      .join('\n');
    this.logger.log(`Policy cache reloaded: ${activePolicies.length} active policies`);
  }

  private async validatePolicyText(policyText: string): Promise<void> {
    const schema = this.schemaService.getCachedSchema();
    const result = this.cedarService.validatePolicy(policyText, schema || undefined);
    if (!result.valid) {
      throw new BadRequestException({
        message: 'Invalid Cedar policy',
        errors: result.errors,
      });
    }
  }
}
