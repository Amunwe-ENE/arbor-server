interface Policy {
  id: string;
  name: string;
  description: string;
  policyText: string;
  isActive: boolean;
  tags: string[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

interface CreatePolicyDto {
  name: string;
  description?: string;
  policyText: string;
  isActive?: boolean;
  tags?: string[];
  createdBy?: string;
}

interface UpdatePolicyDto {
  name?: string;
  description?: string;
  policyText?: string;
  isActive?: boolean;
  tags?: string[];
}

export function usePolicies() {
  const { api } = useAuthzApi();

  async function list(filters?: { isActive?: boolean; tags?: string[] }): Promise<Policy[]> {
    const params = new URLSearchParams();
    if (filters?.isActive !== undefined) params.set('isActive', String(filters.isActive));
    if (filters?.tags?.length) params.set('tags', filters.tags.join(','));
    const qs = params.toString();
    return api<Policy[]>(`/policies${qs ? '?' + qs : ''}`);
  }

  async function get(id: string): Promise<Policy> {
    return api<Policy>(`/policies/${id}`);
  }

  async function create(dto: CreatePolicyDto): Promise<Policy> {
    return api<Policy>('/policies', { method: 'POST', body: JSON.stringify(dto) });
  }

  async function update(id: string, dto: UpdatePolicyDto): Promise<Policy> {
    return api<Policy>(`/policies/${id}`, { method: 'PUT', body: JSON.stringify(dto) });
  }

  async function toggle(id: string, isActive: boolean): Promise<Policy> {
    return api<Policy>(`/policies/${id}/toggle`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    });
  }

  async function remove(id: string): Promise<void> {
    await api(`/policies/${id}`, { method: 'DELETE' });
  }

  async function validate(policyText: string): Promise<{ valid: boolean; errors: string[] }> {
    return api('/policies/validate', {
      method: 'POST',
      body: JSON.stringify({ policyText }),
    });
  }

  return { list, get, create, update, toggle, remove, validate };
}
