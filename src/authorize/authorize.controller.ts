import { Controller, Post, Body, Req } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Request } from 'express';
import { AuthorizeService } from './authorize.service';
import { AuthorizeRequestDto } from './dto/authorize-request.dto';

@ApiTags('authorize')
@Controller()
export class AuthorizeController {
  constructor(private readonly authorizeService: AuthorizeService) {}

  @Post('authorize')
  @ApiOperation({ summary: 'Evaluate authorization request and return signed decision' })
  authorize(@Body() dto: AuthorizeRequestDto, @Req() req: Request) {
    return this.authorizeService.authorize(
      {
        principal: dto.principal,
        action: dto.action,
        resource: dto.resource,
        context: dto.context ?? {},
        entities: dto.entities,
      },
      req.ip ?? '',
    );
  }

  @Post('test-authz')
  @ApiOperation({ summary: 'Dry-run evaluation without signing or audit logging' })
  testAuthorize(@Body() dto: AuthorizeRequestDto) {
    return this.authorizeService.testAuthorize({
      principal: dto.principal,
      action: dto.action,
      resource: dto.resource,
      context: dto.context ?? {},
      entities: dto.entities,
    });
  }
}
