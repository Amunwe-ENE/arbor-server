import { Injectable } from '@nestjs/common';
import { EntityResolver, CedarEntity } from '@arbor-authz/nestjs';

@Injectable()
export class TestEntityResolver implements EntityResolver {
  async resolve(params: {
    principal: string;
    resource: string;
    action: string;
    context: Record<string, any>;
    request: any;
  }): Promise<CedarEntity[]> {
    const entities: CedarEntity[] = [];

    // Parse principal
    const principalType = params.principal.split('::')[0];
    const principalId = params.principal.match(/::"(.+)"/)?.[1] ?? '';

    if (principalType === 'Customer') {
      entities.push({
        uid: { type: 'Customer', id: principalId },
        attrs: { verified: true, dailyLimit: 1000 },
        parents: [{ type: 'CustomerGroup', id: 'premium' }],
      });
      entities.push({
        uid: { type: 'CustomerGroup', id: 'premium' },
        attrs: {},
        parents: [],
      });
    }

    if (principalType === 'StaffMember') {
      entities.push({
        uid: { type: 'StaffMember', id: principalId },
        attrs: { department: 'engineering' },
        parents: [{ type: 'StaffRole', id: 'admin' }],
      });
      entities.push({
        uid: { type: 'StaffRole', id: 'admin' },
        attrs: {},
        parents: [],
      });
    }

    // Parse resource
    const resourceType = params.resource.split('::')[0];
    const resourceId = params.resource.match(/::"(.+)"/)?.[1] ?? '';

    if (resourceType === 'Payment' && resourceId !== 'new') {
      entities.push({
        uid: { type: 'Payment', id: resourceId },
        attrs: { amount: 500, status: 'pending', owner: { __entity: { type: 'Customer', id: 'alice' } } },
        parents: [],
      });
    }

    return entities;
  }
}
