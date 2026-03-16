interface AuditEntry {
  id: string;
  principal: string;
  action: string;
  resource: string;
  contextHash: string;
  decision: string;
  reasons: Record<string, any>;
  signedToken: string;
  durationMs: number;
  callerIp: string;
  createdAt: string;
}

interface AuditResult {
  data: AuditEntry[];
  total: number;
}

export function useAuditLog() {
  const { api } = useAuthzApi();

  async function query(filters?: {
    principal?: string;
    action?: string;
    decision?: string;
    from?: string;
    to?: string;
    limit?: number;
    offset?: number;
  }): Promise<AuditResult> {
    const params = new URLSearchParams();
    if (filters?.principal) params.set('principal', filters.principal);
    if (filters?.action) params.set('action', filters.action);
    if (filters?.decision) params.set('decision', filters.decision);
    if (filters?.from) params.set('from', filters.from);
    if (filters?.to) params.set('to', filters.to);
    if (filters?.limit) params.set('limit', String(filters.limit));
    if (filters?.offset) params.set('offset', String(filters.offset));
    const qs = params.toString();
    return api<AuditResult>(`/audit-log${qs ? '?' + qs : ''}`);
  }

  return { query };
}
