interface TestResult {
  decision: 'Allow' | 'Deny';
  determining_policies: string[];
  all_policies_evaluated: number;
  entities_received: number;
  evaluation_time_ms: number;
}

export function useTestBench() {
  const { api } = useAuthzApi();

  async function evaluate(request: {
    principal: string;
    action: string;
    resource: string;
    context: Record<string, any>;
    entities: any[];
  }): Promise<TestResult> {
    return api<TestResult>('/test-authz', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  return { evaluate };
}
