import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import * as fs from 'fs';

@Injectable()
export class KeyService implements OnModuleInit {
  private readonly logger = new Logger(KeyService.name);

  private privateKey: crypto.KeyObject;
  private publicKey: crypto.KeyObject;
  private keyId: string;

  private prevPublicKey: crypto.KeyObject | null = null;
  private prevKeyId: string | null = null;

  constructor(private readonly config: ConfigService) {}

  onModuleInit() {
    const privatePath = this.config.get<string>('AUTHZ_PRIVATE_KEY_FILE');
    const publicPath = this.config.get<string>('AUTHZ_PUBLIC_KEY_FILE');
    this.keyId = this.config.get<string>('AUTHZ_KEY_ID', 'key-001');

    if (privatePath && fs.existsSync(privatePath)) {
      const privatePem = fs.readFileSync(privatePath, 'utf-8');
      this.privateKey = crypto.createPrivateKey(privatePem);
      this.logger.log(`Private key loaded from ${privatePath}`);
    } else {
      this.logger.warn('No private key file found, generating ephemeral key pair');
      const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', {
        modulusLength: 2048,
      });
      this.privateKey = privateKey;
      this.publicKey = publicKey;
      return;
    }

    if (publicPath && fs.existsSync(publicPath)) {
      const publicPem = fs.readFileSync(publicPath, 'utf-8');
      this.publicKey = crypto.createPublicKey(publicPem);
      this.logger.log(`Public key loaded from ${publicPath}`);
    } else {
      this.publicKey = crypto.createPublicKey(this.privateKey);
    }

    // Optional: previous key for rotation
    const prevPublicPath = this.config.get<string>('AUTHZ_PREV_PUBLIC_KEY_FILE');
    const prevKeyId = this.config.get<string>('AUTHZ_PREV_KEY_ID');
    if (prevPublicPath && fs.existsSync(prevPublicPath) && prevKeyId) {
      const prevPem = fs.readFileSync(prevPublicPath, 'utf-8');
      this.prevPublicKey = crypto.createPublicKey(prevPem);
      this.prevKeyId = prevKeyId;
      this.logger.log(`Previous public key loaded (kid: ${prevKeyId})`);
    }
  }

  getPrivateKey(): crypto.KeyObject {
    return this.privateKey;
  }

  getPublicKey(): crypto.KeyObject {
    return this.publicKey;
  }

  getKeyId(): string {
    return this.keyId;
  }

  getJwks(): { keys: any[] } {
    const primaryJwk = this.publicKey.export({ format: 'jwk' });
    const keys: any[] = [
      {
        ...primaryJwk,
        kid: this.keyId,
        use: 'sig',
        alg: 'RS256',
      },
    ];

    if (this.prevPublicKey && this.prevKeyId) {
      const prevJwk = this.prevPublicKey.export({ format: 'jwk' });
      keys.push({
        ...prevJwk,
        kid: this.prevKeyId,
        use: 'sig',
        alg: 'RS256',
      });
    }

    return { keys };
  }
}
