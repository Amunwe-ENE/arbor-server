import { Injectable, Logger } from '@nestjs/common';
import * as crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import { CedarService } from '../cedar/cedar.service';
import { PoliciesService } from '../policies/policies.service';
import { SchemaService } from '../schema/schema.service';
import { SigningService } from '../signing/signing.service';
import { AuditService } from '../audit/audit.service';
import { CedarEntity } from '../cedar/cedar.interfaces';
import { ConfigService } from '@nestjs/config';

export interface AuthorizeRequest {
  principal: string;
  action: string;
  resource: string;
  context: Record<string, any>;
  entities: CedarEntity[];
}

export interface AuthorizeResponse {
  decision: 'Allow' | 'Deny';
  token: string;
  diagnostics: {
    reason: string[];
    errors: string[];
  };
}

export interface TestAuthzResponse {
  decision: 'Allow' | 'Deny';
  determining_policies: string[];
  all_policies_evaluated: number;
  entities_received: number;
  evaluation_time_ms: number;
}

function sortKeys(obj: any): any {
  if (Array.isArray(obj)) return obj.map(sortKeys);
  if (obj && typeof obj === 'object') {
    const sorted: Record<string, any> = {};
    for (const key of Object.keys(obj).sort()) {
      sorted[key] = sortKeys(obj[key]);
    }
    return sorted;
  }
  return obj;
}

function sha256(data: string): string {
  return 'sha256:' + crypto.createHash('sha256').update(data).digest('hex');
}

@Injectable()
export class AuthorizeService {
  private readonly logger = new Logger(AuthorizeService.name);

  constructor(
    private readonly cedarService: CedarService,
    private readonly policiesService: PoliciesService,
    private readonly schemaService: SchemaService,
    private readonly signingService: SigningService,
    private readonly auditService: AuditService,
    private readonly config: ConfigService,
  ) {}

  async authorize(
    request: AuthorizeRequest,
    callerIp: string,
  ): Promise<AuthorizeResponse> {
    const start = Date.now();

    const policies = this.policiesService.getCachedPolicies();
    const schema = this.config.get('VALIDATE_ENTITIES_AGAINST_SCHEMA') === 'true'
      ? this.schemaService.getCachedSchema()
      : undefined;

    const result = this.cedarService.evaluate({
      principal: request.principal,
      action: request.action,
      resource: request.resource,
      context: request.context,
      entities: request.entities,
      policies,
      schema,
    });

    const contextHash = sha256(JSON.stringify(sortKeys(request.context)));
    const entityHash = sha256(JSON.stringify(sortKeys(request.entities)));
    const jti = uuidv4();

    const token = this.signingService.sign({
      dec: result.decision,
      pri: request.principal,
      act: request.action,
      res: request.resource,
      chash: contextHash,
      ehash: entityHash,
      jti,
    });

    const durationMs = Date.now() - start;

    // Fire-and-forget audit log
    this.auditService
      .log({
        principal: request.principal,
        action: request.action,
        resource: request.resource,
        contextHash,
        decision: result.decision,
        reasons: result.diagnostics,
        signedToken: token,
        durationMs,
        callerIp,
      })
      .catch((err) => this.logger.error('Audit log write failed', err));

    return {
      decision: result.decision,
      token,
      diagnostics: result.diagnostics,
    };
  }

  testAuthorize(request: AuthorizeRequest): TestAuthzResponse {
    const start = Date.now();

    const policies = this.policiesService.getCachedPolicies();
    const policyCount = policies
      ? policies.split(/(?:permit|forbid)\s*\(/).length - 1
      : 0;

    const result = this.cedarService.evaluate({
      principal: request.principal,
      action: request.action,
      resource: request.resource,
      context: request.context,
      entities: request.entities,
      policies,
    });

    return {
      decision: result.decision,
      determining_policies: result.diagnostics.reason,
      all_policies_evaluated: policyCount,
      entities_received: request.entities.length,
      evaluation_time_ms: Date.now() - start,
    };
  }
}
