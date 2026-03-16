interface CedarSchema {
  id?: string;
  schemaText: string;
  updatedBy: string;
  updatedAt: string | null;
}

export function useSchema() {
  const { api } = useAuthzApi();

  async function get(): Promise<CedarSchema> {
    return api<CedarSchema>('/schema');
  }

  async function update(schemaText: string, updatedBy?: string): Promise<CedarSchema> {
    return api<CedarSchema>('/schema', {
      method: 'PUT',
      body: JSON.stringify({ schemaText, updatedBy }),
    });
  }

  return { get, update };
}
