import * as crypto from 'crypto';
import * as jwt from 'jsonwebtoken';
import { SigningService } from './signing.service';
import { KeyService } from './key.service';

describe('SigningService', () => {
  let signingService: SigningService;
  let keyPair: { privateKey: crypto.KeyObject; publicKey: crypto.KeyObject };

  beforeEach(() => {
    keyPair = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });

    const mockKeyService = {
      getPrivateKey: () => keyPair.privateKey,
      getKeyId: () => 'test-key-001',
    } as unknown as KeyService;

    const mockConfig = {
      get: (key: string, defaultVal?: any) => {
        if (key === 'AUTHZ_DECISION_TTL_SECONDS') return 10;
        return defaultVal;
      },
    } as any;

    signingService = new SigningService(mockKeyService, mockConfig);
  });

  it('signs a payload and returns a JWT string', () => {
    const token = signingService.sign({ dec: 'Allow', sub: 'test' });
    expect(typeof token).toBe('string');
    expect(token.split('.').length).toBe(3);
  });

  it('produces a token verifiable with the public key', () => {
    const payload = { dec: 'Allow', pri: 'User::"alice"' };
    const token = signingService.sign(payload);

    const publicPem = keyPair.publicKey.export({ type: 'spki', format: 'pem' }) as string;
    const decoded = jwt.verify(token, publicPem, { algorithms: ['RS256'] }) as any;

    expect(decoded.dec).toBe('Allow');
    expect(decoded.pri).toBe('User::"alice"');
  });

  it('sets the correct kid in the JWT header', () => {
    const token = signingService.sign({ dec: 'Deny' });
    const header = JSON.parse(
      Buffer.from(token.split('.')[0], 'base64url').toString(),
    );
    expect(header.kid).toBe('test-key-001');
    expect(header.alg).toBe('RS256');
  });

  it('sets an expiration claim', () => {
    const token = signingService.sign({ dec: 'Allow' });
    const publicPem = keyPair.publicKey.export({ type: 'spki', format: 'pem' }) as string;
    const decoded = jwt.verify(token, publicPem, { algorithms: ['RS256'] }) as any;

    expect(decoded.exp).toBeDefined();
    expect(decoded.exp - decoded.iat).toBe(10);
  });
});
