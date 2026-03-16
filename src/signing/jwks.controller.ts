import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { KeyService } from './key.service';

@ApiTags('keys')
@Controller('.well-known')
export class JwksController {
  constructor(private readonly keyService: KeyService) {}

  @Get('jwks.json')
  getJwks() {
    return this.keyService.getJwks();
  }
}
