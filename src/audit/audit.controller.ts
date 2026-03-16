import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiSecurity } from '@nestjs/swagger';
import { AuditService } from './audit.service';
import { AdminAuthGuard } from '../admin-auth/admin-auth.guard';

@ApiTags('audit')
@ApiSecurity('admin-api-key')
@Controller('audit-log')
@UseGuards(AdminAuthGuard)
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  findAll(
    @Query('principal') principal?: string,
    @Query('action') action?: string,
    @Query('decision') decision?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    return this.auditService.findAll({
      principal,
      action,
      decision,
      from: from ? new Date(from) : undefined,
      to: to ? new Date(to) : undefined,
      limit: limit ? parseInt(limit, 10) : undefined,
      offset: offset ? parseInt(offset, 10) : undefined,
    });
  }
}
