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

  evaluate(input: EvaluateInput): EvaluateResult {
    const call = {
      principal: input.principal,
      action: input.action,
      resource: input.resource,
      context: input.context,
      policies: {
        staticPolicies: input.policies,
        templates: {},
        templateLinks: [],
      },
      entities: input.entities,
      schema: input.schema ? { json: JSON.parse(input.schema) } : undefined,
    };

    const result = this.cedarWasm.isAuthorized(call);

    return {
      decision: result.decision === 'allow' ? 'Allow' : 'Deny',
      diagnostics: {
        reason: result.diagnostics?.reason ?? [],
        errors: result.diagnostics?.errors ?? [],
      },
    };
  }

  validatePolicy(policyText: string, schemaText?: string): ValidationResult {
    try {
      const result = this.cedarWasm.checkParsePolicySet(policyText);
      if (result.type === 'error') {
        return {
          valid: false,
          errors: result.errors?.map((e: any) => e.message ?? String(e)) ?? ['Parse error'],
        };
      }

      if (schemaText) {
        const valResult = this.cedarWasm.validatePolicySet(
          policyText,
          { json: JSON.parse(schemaText) },
        );
        if (valResult.type === 'error' || (valResult.validationErrors?.length > 0)) {
          return {
            valid: false,
            errors:
              valResult.validationErrors?.map((e: any) => e.message ?? String(e)) ??
              valResult.errors?.map((e: any) => e.message ?? String(e)) ??
              ['Validation error'],
          };
        }
      }

      return { valid: true, errors: [] };
    } catch (err: any) {
      return { valid: false, errors: [err.message ?? 'Unknown error'] };
    }
  }

  checkParse(policyText: string): ValidationResult {
    try {
      const result = this.cedarWasm.checkParsePolicySet(policyText);
      if (result.type === 'error') {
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
