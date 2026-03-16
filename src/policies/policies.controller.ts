import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  ParseUUIDPipe,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiSecurity } from '@nestjs/swagger';
import { PoliciesService } from './policies.service';
import { CreatePolicyDto } from './dto/create-policy.dto';
import { UpdatePolicyDto } from './dto/update-policy.dto';
import { TogglePolicyDto } from './dto/toggle-policy.dto';
import { AdminAuthGuard } from '../admin-auth/admin-auth.guard';

@ApiTags('policies')
@ApiSecurity('admin-api-key')
@Controller('policies')
@UseGuards(AdminAuthGuard)
export class PoliciesController {
  constructor(private readonly policiesService: PoliciesService) {}

  @Get()
  findAll(
    @Query('isActive') isActive?: string,
    @Query('tags') tags?: string,
  ) {
    const filters: { isActive?: boolean; tags?: string[] } = {};

    if (isActive !== undefined) {
      filters.isActive = isActive === 'true';
    }

    if (tags) {
      filters.tags = tags.split(',').map((t) => t.trim());
    }

    return this.policiesService.findAll(filters);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.policiesService.findOne(id);
  }

  @Post()
  create(@Body() dto: CreatePolicyDto) {
    return this.policiesService.create(dto);
  }

  @Put(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePolicyDto,
  ) {
    return this.policiesService.update(id, dto);
  }

  @Patch(':id/toggle')
  toggle(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: TogglePolicyDto,
  ) {
    return this.policiesService.toggle(id, dto.isActive);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.policiesService.remove(id);
  }

  @Post('validate')
  validate(@Body('policyText') policyText: string) {
    return this.policiesService.validate(policyText);
  }
}
