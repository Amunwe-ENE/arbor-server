import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { AuditLog } from './audit-log.entity';

export interface AuditEntry {
  principal: string;
  action: string;
  resource: string;
  contextHash: string;
  decision: string;
  reasons: Record<string, any>;
  signedToken: string;
  durationMs: number;
  callerIp: string;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);
  private readonly enabled: boolean;

  constructor(
    @InjectRepository(AuditLog)
    private readonly auditRepo: Repository<AuditLog>,
    private readonly config: ConfigService,
  ) {
    this.enabled = this.config.get('AUDIT_LOG_ENABLED', 'true') === 'true';
  }

  async log(entry: AuditEntry): Promise<void> {
    if (!this.enabled) return;

    try {
      const record = this.auditRepo.create(entry);
      await this.auditRepo.save(record);
    } catch (err) {
      this.logger.error('Failed to write audit log', err);
    }
  }

  async findAll(filters?: {
    principal?: string;
    action?: string;
    decision?: string;
    from?: Date;
    to?: Date;
    limit?: number;
    offset?: number;
  }): Promise<{ data: AuditLog[]; total: number }> {
    const qb = this.auditRepo.createQueryBuilder('a');

    if (filters?.principal) {
      qb.andWhere('a.principal ILIKE :principal', {
        principal: `%${filters.principal}%`,
      });
    }

    if (filters?.action) {
      qb.andWhere('a.action = :action', { action: filters.action });
    }

    if (filters?.decision) {
      qb.andWhere('a.decision = :decision', { decision: filters.decision });
    }

    if (filters?.from) {
      qb.andWhere('a.created_at >= :from', { from: filters.from });
    }

    if (filters?.to) {
      qb.andWhere('a.created_at <= :to', { to: filters.to });
    }

    qb.orderBy('a.created_at', 'DESC');
    qb.take(filters?.limit ?? 50);
    qb.skip(filters?.offset ?? 0);

    const [data, total] = await qb.getManyAndCount();
    return { data, total };
  }
}
