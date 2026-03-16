interface PolicyFormState {
  effect: 'permit' | 'forbid';
  principal: {
    type: string;
    id: string;
    mode: 'any' | 'specific' | 'in_group';
    groupType?: string;
    groupId?: string;
  };
  actions: string[];
  resource: {
    type: string;
    id: string;
    mode: 'any' | 'specific' | 'is_type';
  };
  conditions: Array<{
    type: 'when' | 'unless';
    field: string;
    operator: string;
    value: string;
    valueType: 'string' | 'number' | 'boolean' | 'entity';
  }>;
}

function formatValue(value: string, valueType: string): string {
  switch (valueType) {
    case 'number':
    case 'boolean':
      return value;
    case 'entity':
      return value;
    default:
      return `"${value}"`;
  }
}

function formatOperator(op: string): string {
  switch (op) {
    case '==': return '==';
    case '!=': return '!=';
    case '<': return '<';
    case '>': return '>';
    case '<=': return '<=';
    case '>=': return '>=';
    case 'in': return 'in';
    case 'contains': return '.contains';
    case 'like': return 'like';
    default: return '==';
  }
}

export function useCedarGenerator() {
  function generate(state: PolicyFormState): string {
    const lines: string[] = [];

    // Effect + scope
    lines.push(`${state.effect} (`);

    // Principal
    if (state.principal.mode === 'any') {
      lines.push('  principal,');
    } else if (state.principal.mode === 'specific') {
      lines.push(`  principal == ${state.principal.type}::"${state.principal.id}",`);
    } else if (state.principal.mode === 'in_group') {
      lines.push(`  principal in ${state.principal.groupType}::"${state.principal.groupId}",`);
    }

    // Action
    if (state.actions.length === 0) {
      lines.push('  action,');
    } else if (state.actions.length === 1) {
      lines.push(`  action == Action::"${state.actions[0]}",`);
    } else {
      const actionList = state.actions.map(a => `Action::"${a}"`).join(', ');
      lines.push(`  action in [${actionList}],`);
    }

    // Resource
    if (state.resource.mode === 'any') {
      lines.push('  resource');
    } else if (state.resource.mode === 'specific') {
      lines.push(`  resource == ${state.resource.type}::"${state.resource.id}"`);
    } else if (state.resource.mode === 'is_type') {
      lines.push(`  resource is ${state.resource.type}`);
    }

    lines.push(')');

    // Conditions
    const whenConditions = state.conditions.filter(c => c.type === 'when');
    const unlessConditions = state.conditions.filter(c => c.type === 'unless');

    if (whenConditions.length > 0) {
      lines.push('when {');
      const parts = whenConditions.map(c => {
        const val = formatValue(c.value, c.valueType);
        if (c.operator === 'contains') {
          return `  context.${c.field}.contains(${val})`;
        }
        return `  context.${c.field} ${formatOperator(c.operator)} ${val}`;
      });
      lines.push(parts.join(' &&\n'));
      lines.push('}');
    }

    if (unlessConditions.length > 0) {
      lines.push('unless {');
      const parts = unlessConditions.map(c => {
        const val = formatValue(c.value, c.valueType);
        if (c.operator === 'contains') {
          return `  context.${c.field}.contains(${val})`;
        }
        return `  context.${c.field} ${formatOperator(c.operator)} ${val}`;
      });
      lines.push(parts.join(' &&\n'));
      lines.push('}');
    }

    lines.push(';');
    return lines.join('\n');
  }

  return { generate };
}
