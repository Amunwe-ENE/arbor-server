import * as crypto from 'crypto';
import * as jwt from 'jsonwebtoken';
import { AuthorizeService } from './authorize.service';

describe('AuthorizeService', () => {
  let service: AuthorizeService;
  let publicPem: string;

  beforeEach(() => {
    const keyPair = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
    publicPem = keyPair.publicKey.export({ type: 'spki', format: 'pem' }) as string;

    const mockCedarService = {
      evaluate: jest.fn().mockReturnValue({
        decision: 'Allow',
        diagnostics: { reason: ['policy0'], errors: [] },
      }),
    };

    const mockPoliciesService = {
      getCachedPolicies: jest.fn().mockReturnValue('permit(principal, action, resource);'),
    };

    const mockSchemaService = {
      getCachedSchema: jest.fn().mockReturnValue(null),
    };

    const mockSigningService = {
      sign: jest.fn().mockImplementation((payload: any) => {
        const privPem = keyPair.privateKey.export({ type: 'pkcs8', format: 'pem' }) as string;
        return jwt.sign(payload, privPem, { algorithm: 'RS256', expiresIn: 5, keyid: 'k1' });
      }),
    };

    const mockAuditService = {
      log: jest.fn().mockResolvedValue(undefined),
    };

    const mockConfig = {
      get: (key: string) => {
        if (key === 'VALIDATE_ENTITIES_AGAINST_SCHEMA') return 'false';
        return undefined;
      },
    };

    service = new AuthorizeService(
      mockCedarService as any,
      mockPoliciesService as any,
      mockSchemaService as any,
      mockSigningService as any,
      mockAuditService as any,
      mockConfig as any,
    );
  });

  describe('authorize', () => {
    const request = {
      principal: 'User::"alice"',
      action: 'Action::"view"',
      resource: 'Doc::"doc1"',
      context: {},
      entities: [
        { uid: { type: 'User', id: 'alice' }, attrs: {}, parents: [] },
      ],
    };

    it('returns Allow decision with a signed JWT', async () => {
      const result = await service.authorize(request, '127.0.0.1');
      expect(result.decision).toBe('Allow');
      expect(result.token).toBeDefined();

      const decoded = jwt.verify(result.token, publicPem, { algorithms: ['RS256'] }) as any;
      expect(decoded.dec).toBe('Allow');
      expect(decoded.pri).toBe('User::"alice"');
      expect(decoded.act).toBe('Action::"view"');
      expect(decoded.res).toBe('Doc::"doc1"');
      expect(decoded.jti).toBeDefined();
      expect(decoded.chash).toMatch(/^sha256:/);
      expect(decoded.ehash).toMatch(/^sha256:/);
    });

    it('includes diagnostics in the response', async () => {
      const result = await service.authorize(request, '127.0.0.1');
      expect(result.diagnostics).toEqual({ reason: ['policy0'], errors: [] });
    });
  });

  describe('testAuthorize', () => {
    it('returns the correct shape without signing a JWT', () => {
      const result = service.testAuthorize({
        principal: 'User::"alice"',
        action: 'Action::"view"',
        resource: 'Doc::"doc1"',
        context: {},
        entities: [],
      });
      expect(result).toHaveProperty('decision', 'Allow');
      expect(result).toHaveProperty('determining_policies');
      expect(result).toHaveProperty('all_policies_evaluated');
      expect(result).toHaveProperty('entities_received', 0);
      expect(result).toHaveProperty('evaluation_time_ms');
      expect(typeof result.evaluation_time_ms).toBe('number');
    });
  });
});
