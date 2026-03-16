export interface CedarEntity {
  uid: { type: string; id: string };
  attrs: Record<string, any>;
  parents: Array<{ type: string; id: string }>;
}

export interface EvaluateInput {
  principal: string;
  action: string;
  resource: string;
  context: Record<string, any>;
  entities: CedarEntity[];
  policies: string;
  schema?: string;
}

export interface EvaluateResult {
  decision: 'Allow' | 'Deny';
  diagnostics: {
    reason: string[];
    errors: string[];
  };
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}
