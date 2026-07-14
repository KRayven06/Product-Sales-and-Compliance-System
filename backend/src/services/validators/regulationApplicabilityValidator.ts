export interface ApplicabilityResult {
  regulationId: number;
  regulationName: string;
  isApplicable: boolean;
  reason: string;
}

export async function evaluateRegulationApplicability(
  pool: any,
  productRow: any,
  regulations: any[]
): Promise<ApplicabilityResult[]> {
  const results: ApplicabilityResult[] = [];

  for (const reg of regulations) {
    const [conditions] = await pool.query(
      'SELECT field, operator, expected_value, is_mandatory FROM RKMS_REGULATION_APPLICABILITY WHERE regulation_id = ?',
      [reg.regulation_id]
    );

    let isApplicable = true;
    let reason = 'Applicable based on domain and region.';

    if ((conditions as any[]).length > 0) {
      let passedAllMandatory = true;
      const failedConditions: string[] = [];

      for (const cond of (conditions as any[])) {
        const productValue = productRow[cond.field];
        let conditionMet = false;

        if (cond.operator === 'EQUALS') {
          // Handle boolean representations
          const expectedStr = String(cond.expected_value).toLowerCase();
          const actualStr = String(productValue).toLowerCase();
          
          if (expectedStr === 'true' || expectedStr === '1') {
            conditionMet = (actualStr === 'true' || actualStr === '1');
          } else if (expectedStr === 'false' || expectedStr === '0') {
            conditionMet = (actualStr === 'false' || actualStr === '0');
          } else {
            conditionMet = (actualStr === expectedStr);
          }
        } else if (cond.operator === 'GREATER_THAN') {
          conditionMet = Number(productValue) > Number(cond.expected_value);
        } else if (cond.operator === 'LESS_THAN') {
          conditionMet = Number(productValue) < Number(cond.expected_value);
        } else if (cond.operator === 'CONTAINS') {
          conditionMet = String(productValue).toLowerCase().includes(String(cond.expected_value).toLowerCase());
        }

        if (!conditionMet) {
          failedConditions.push(`${cond.field} ${cond.operator} ${cond.expected_value}`);
          if (cond.is_mandatory) {
            passedAllMandatory = false;
          }
        }
      }

      if (!passedAllMandatory) {
        isApplicable = false;
        reason = `Not applicable. Product did not meet mandatory conditions: ${failedConditions.join(' AND ')}.`;
      } else if (failedConditions.length > 0) {
        reason = `Applicable, but failed optional applicability filters: ${failedConditions.join(', ')}`;
      } else {
        reason = 'Applicable. Product met all dynamic conditions.';
      }
    }

    results.push({
      regulationId: reg.regulation_id,
      regulationName: reg.name,
      isApplicable,
      reason
    });
  }

  return results;
}
