import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';

@Injectable()
export class AdminAuthGuard implements CanActivate {
  private readonly mode: string;
  private readonly apiKey: string;

  constructor(private readonly config: ConfigService) {
    this.mode = this.config.get('ADMIN_AUTH_MODE', 'api_key');
    this.apiKey = this.config.get('ADMIN_API_KEY', '');
  }

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();

    if (this.mode === 'api_key') {
      return this.validateApiKey(req);
    }

    // JWT mode can be added later
    throw new UnauthorizedException('Unsupported auth mode');
  }

  private validateApiKey(req: Request): boolean {
    const key = req.headers['x-api-key'] as string;
    if (!key || key !== this.apiKey) {
      throw new UnauthorizedException('Invalid API key');
    }
    return true;
  }
}
