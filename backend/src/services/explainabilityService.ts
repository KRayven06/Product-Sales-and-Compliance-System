import { getDb } from '../database/connection';
import mysql from 'mysql2/promise';

export class ExplainabilityService {
  /**
   * Generates a fully deterministic, auditor-friendly explanation
   * tracing the evaluation of a specific rule.
   */
  static async generateDeterministicExplanation(evaluationId: number, ruleId: number) {
    const pool = getDb();
    const [rows] = await pool.query<mysql.RowDataPacket[]>(
      `SELECT 
          r.rule_name as rule_name,
          l.actual_value as actual,
          r.expected_value as expected,
          l.operator as operator,
          dt.name as evidence,
          l.reason as reason,
          r.recommendation as recommendation,
          reg.name as source,
          c.clause_number as clause
       FROM RULE_EXECUTION_LOG l
       JOIN RKMS_Rule r ON l.rule_id = r.rule_id
       JOIN RKMS_Requirement req ON r.req_id = req.req_id
       JOIN RKMS_Clause c ON req.clause_id = c.clause_id
       JOIN RKMS_Section s ON c.section_id = s.section_id
       JOIN RKMS_Regulation_Version v ON s.version_id = v.version_id
       JOIN RKMS_Regulation reg ON v.regulation_id = reg.regulation_id
       LEFT JOIN RKMS_Rule_Evidence re ON r.rule_id = re.rule_id
       LEFT JOIN DOCUMENT_TYPE dt ON re.type_id = dt.type_id
       WHERE l.evaluation_id = ? AND l.rule_id = ?
       LIMIT 1`,
      [evaluationId, ruleId]
    );

    if (rows.length === 0) {
      throw new Error(`Rule execution log not found for Evaluation ID: ${evaluationId}, Rule ID: ${ruleId}`);
    }

    const data = rows[0];

    return [
      { step: "Rule", value: data.rule_name },
      { step: "Actual", value: data.actual || "NULL" },
      { step: "Expected", value: data.expected || "NULL" },
      { step: "Operator", value: data.operator || "EXISTS" },
      { step: "Evidence", value: data.evidence || "Not Specified" },
      { step: "Reason", value: data.reason },
      { step: "Recommendation", value: data.recommendation },
      { step: "Source", value: data.source },
      { step: "Clause", value: data.clause }
    ];
  }

  /**
   * Formats the explanation as a readable string trace with ↓ arrows.
   */
  static async getExplanationString(evaluationId: number, ruleId: number) {
    const trace = await this.generateDeterministicExplanation(evaluationId, ruleId);
    return trace.map(t => `${t.step}: ${t.value}`).join('\n↓\n');
  }
}
