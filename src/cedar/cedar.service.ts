import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import {
  EvaluateInput,
  EvaluateResult,
  ValidationResult,
} from './cedar.interfaces';

@Injectable()
export class CedarService implements OnModuleInit {
  private readonly logger = new Logger(CedarService.name);
  private cedarWasm: any;

  async onModuleInit() {
    try {
      this.cedarWasm = await import('@cedar-policy/cedar-wasm/nodejs');
      this.logger.log('Cedar WASM engine loaded');
    } catch (err) {
      this.logger.error('Failed to load Cedar WASM', err);
      throw err;
    }
  }

  private parseEntityRef(ref: string): { type: string; id: string } {
    // Parse "Type::\"id\"" into {type, id}
    const match = ref.match(/^(.+)::"(.+)"$/);
    if (match) {
      return { type: match[1], id: match[2] };
    }
    // Fallback: try splitting on ::
    const parts = ref.split('::');
    return { type: parts[0], id: parts.slice(1).join('::').replace(/^"|"$/g, '') };
  }

  evaluate(input: EvaluateInput): EvaluateResult {
    const call = {
      principal: this.parseEntityRef(input.principal),
      action: this.parseEntityRef(input.action),
      resource: this.parseEntityRef(input.resource),
      context: input.context,
      policies: this.toPolicySet(input.policies),
      entities: input.entities,
    };

    const result = this.cedarWasm.isAuthorized(call);

    if (result.type === 'failure') {
      const errors = result.errors?.map((e: any) => e.message ?? String(e)) ?? [];
      this.logger.error('Cedar evaluation failed', errors);
      return { decision: 'Deny', diagnostics: { reason: [], errors } };
    }

    const response = result.response ?? result;
    return {
      decision: response.decision === 'allow' ? 'Allow' : 'Deny',
      diagnostics: {
        reason: response.diagnostics?.reason ?? [],
        errors: response.diagnostics?.errors?.map((e: any) => e.message ?? String(e)) ?? [],
      },
    };
  }

  private toPolicySet(policyText: string) {
    return { staticPolicies: policyText, templates: {}, templateLinks: [] };
  }

  validatePolicy(policyText: string, _schemaText?: string): ValidationResult {
    // Cedar 4.x WASM validate() only accepts JSON schema, which auto-namespaces
    // entity types (e.g. json::Customer), conflicting with unqualified policy types.
    // Parse validation catches syntax errors; schema-aware validation is not
    // supported in Cedar WASM 4.x without namespaced policies.
    return this.checkParse(policyText);
  }

  checkParseSchema(schemaText: string): ValidationResult {
    try {
      const result = this.cedarWasm.checkParseSchema(schemaText);
      if (result.type !== 'success') {
        return {
          valid: false,
          errors: result.errors?.map((e: any) => e.message ?? String(e)) ?? ['Schema parse error'],
        };
      }
      return { valid: true, errors: [] };
    } catch (err: any) {
      return { valid: false, errors: [err.message ?? 'Unknown error'] };
    }
  }

  checkParse(policyText: string): ValidationResult {
    try {
      const result = this.cedarWasm.checkParsePolicySet(this.toPolicySet(policyText));
      if (result.type !== 'success') {
        return {
          valid: false,
          errors: result.errors?.map((e: any) => e.message ?? String(e)) ?? ['Parse error'],
        };
      }
      return { valid: true, errors: [] };
    } catch (err: any) {
      return { valid: false, errors: [err.message ?? 'Unknown error'] };
    }
  }
}
