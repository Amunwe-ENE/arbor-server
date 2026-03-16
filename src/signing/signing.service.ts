import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as jwt from 'jsonwebtoken';
import { KeyService } from './key.service';

@Injectable()
export class SigningService {
  private readonly ttlSeconds: number;

  constructor(
    private readonly keyService: KeyService,
    private readonly config: ConfigService,
  ) {
    this.ttlSeconds = this.config.get<number>(
      'AUTHZ_DECISION_TTL_SECONDS',
      5,
    );
  }

  sign(payload: Record<string, any>): string {
    const privateKeyPem = this.keyService
      .getPrivateKey()
      .export({ type: 'pkcs8', format: 'pem' }) as string;

    return jwt.sign(payload, privateKeyPem, {
      algorithm: 'RS256',
      expiresIn: this.ttlSeconds,
      keyid: this.keyService.getKeyId(),
    });
  }
}
