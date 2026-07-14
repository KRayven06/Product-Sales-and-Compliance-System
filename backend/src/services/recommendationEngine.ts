export interface EnterpriseRecommendation {
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
  issue: string;
  impact: string;
  regulation: string;
  recommendation: string;
  estimatedFix: string;
}

export function generateEnterpriseRecommendation(
  ruleName: string,
  severity: string,
  recommendationText: string,
  regulationName: string,
  reason: string
): EnterpriseRecommendation {
  let priority: 'Critical' | 'High' | 'Medium' | 'Low' = 'Medium';
  if (severity === 'CRITICAL') priority = 'Critical';
  if (severity === 'HIGH') priority = 'High';
  if (severity === 'LOW') priority = 'Low';

  let estimatedFix = '30 minutes';
  if (reason.includes('Missing required document')) estimatedFix = '1 hour (Obtain and upload document)';
  if (reason.includes('Missing required content')) estimatedFix = '15 minutes (Update document content)';
  
  return {
    priority,
    issue: reason || `Failed rule: ${ruleName}`,
    impact: `Violates ${regulationName}`,
    regulation: regulationName,
    recommendation: recommendationText || 'Review and upload missing evidence.',
    estimatedFix
  };
}
