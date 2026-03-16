import { CedarService } from './cedar.service';

describe('CedarService', () => {
  let service: CedarService;

  beforeEach(async () => {
    service = new CedarService();
    await service.onModuleInit();
  });

  describe('checkParse', () => {
    it('accepts valid Cedar policy text', () => {
      const result = service.checkParse('permit(principal, action, resource);');
      expect(result).toEqual({ valid: true, errors: [] });
    });

    it('rejects invalid Cedar policy text', () => {
      const result = service.checkParse('permit(');
      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it('accepts multiple policies', () => {
      const text = `
        permit(principal, action, resource);
        forbid(principal, action, resource) when { context.ip == "evil" };
      `;
      const result = service.checkParse(text);
      expect(result).toEqual({ valid: true, errors: [] });
    });
  });

  describe('validatePolicy', () => {
    it('delegates to checkParse', () => {
      const valid = service.validatePolicy('permit(principal, action, resource);');
      expect(valid).toEqual({ valid: true, errors: [] });

      const invalid = service.validatePolicy('permit(');
      expect(invalid.valid).toBe(false);
    });
  });

  describe('evaluate', () => {
    it('returns Allow when policy permits', () => {
      const result = service.evaluate({
        principal: 'User::"alice"',
        action: 'Action::"view"',
        resource: 'Doc::"doc1"',
        context: {},
        entities: [
          { uid: { type: 'User', id: 'alice' }, attrs: {}, parents: [] },
          { uid: { type: 'Doc', id: 'doc1' }, attrs: {}, parents: [] },
        ],
        policies: 'permit(principal, action, resource);',
      });
      expect(result.decision).toBe('Allow');
    });

    it('returns Deny when no policy matches', () => {
      const result = service.evaluate({
        principal: 'User::"alice"',
        action: 'Action::"view"',
        resource: 'Doc::"doc1"',
        context: {},
        entities: [
          { uid: { type: 'User', id: 'alice' }, attrs: {}, parents: [] },
          { uid: { type: 'Doc', id: 'doc1' }, attrs: {}, parents: [] },
        ],
        policies: 'forbid(principal, action, resource);',
      });
      expect(result.decision).toBe('Deny');
    });

    it('returns Deny when no policies are provided', () => {
      const result = service.evaluate({
        principal: 'User::"alice"',
        action: 'Action::"view"',
        resource: 'Doc::"doc1"',
        context: {},
        entities: [],
        policies: '',
      });
      expect(result.decision).toBe('Deny');
    });

    it('parses entity refs with special characters', () => {
      const result = service.evaluate({
        principal: 'Namespace::Type::"id-with-dashes"',
        action: 'Action::"do-thing"',
        resource: 'Res::"123"',
        context: {},
        entities: [
          { uid: { type: 'Namespace::Type', id: 'id-with-dashes' }, attrs: {}, parents: [] },
          { uid: { type: 'Res', id: '123' }, attrs: {}, parents: [] },
        ],
        policies: 'permit(principal, action, resource);',
      });
      expect(result.decision).toBe('Allow');
    });
  });
});
