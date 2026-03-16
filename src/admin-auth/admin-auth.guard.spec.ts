import { AdminAuthGuard } from './admin-auth.guard';
import { UnauthorizedException, ExecutionContext } from '@nestjs/common';

function createMockContext(headers: Record<string, string>): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => ({ headers }),
    }),
  } as unknown as ExecutionContext;
}

describe('AdminAuthGuard', () => {
  let guard: AdminAuthGuard;

  beforeEach(() => {
    const mockConfig = {
      get: (key: string, defaultVal?: any) => {
        if (key === 'ADMIN_AUTH_MODE') return 'api_key';
        if (key === 'ADMIN_API_KEY') return 'my-secret-key';
        return defaultVal;
      },
    } as any;

    guard = new AdminAuthGuard(mockConfig);
  });

  it('allows request with correct API key', () => {
    const ctx = createMockContext({ 'x-api-key': 'my-secret-key' });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('rejects request with wrong API key', () => {
    const ctx = createMockContext({ 'x-api-key': 'wrong-key' });
    expect(() => guard.canActivate(ctx)).toThrow(UnauthorizedException);
  });

  it('rejects request with no API key', () => {
    const ctx = createMockContext({});
    expect(() => guard.canActivate(ctx)).toThrow(UnauthorizedException);
  });

  it('rejects request with empty API key', () => {
    const ctx = createMockContext({ 'x-api-key': '' });
    expect(() => guard.canActivate(ctx)).toThrow(UnauthorizedException);
  });
});
