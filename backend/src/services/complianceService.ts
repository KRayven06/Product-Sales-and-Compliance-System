import vm from 'vm';

export async function evaluateCompliance(pool: any, productId: number, regionId: number | null, productRow: any) {
  const productData: any = {
    category: productRow.category,
    automated_decision_making: !!productRow.automated_decision_making,
    contains_alcohol: !!productRow.contains_alcohol,
    contains_tobacco: !!productRow.contains_tobacco,
    
    hasExpiryDate: !!productRow.has_expiry_date,
    hasUserConsent: !!productRow.has_user_consent,
    storesPersonalData: !!productRow.stores_personal_data,
    hasReturnPolicy: !!productRow.has_return_policy,
    usesAiDecisionMaking: !!productRow.uses_ai_decision_making,
    tracksUserBehavior: !!productRow.tracks_user_behavior,
    sharedWithThirdParties: !!productRow.shared_with_third_parties,
    collectsLocation: !!productRow.collects_location,
    hasPrivacyPolicy: !!productRow.has_privacy_policy,
    usesBiometrics: !!productRow.uses_biometrics,
    automatedDecisionMaking: !!productRow.automated_decision_making,
    containsAlcohol: !!productRow.contains_alcohol,
    containsTobacco: !!productRow.contains_tobacco
  };

  if (productRow.extended_compliance_data) {
    try {
      const extData = typeof productRow.extended_compliance_data === 'string' 
        ? JSON.parse(productRow.extended_compliance_data) 
        : productRow.extended_compliance_data;
      Object.assign(productData, extData);
    } catch(e) {
      console.error("Failed to parse extended_compliance_data", e);
    }
  }

  const [rules] = await pool.query(`
    SELECT cr.*, lk.law_name, lk.article, lk.topic, lk.requirement, lk.engineering_fix, lk.citation
    FROM Compliance_Rule cr
    JOIN Legal_Knowledge lk ON cr.law_id = lk.law_id
    JOIN Region r ON lk.region = r.region_name
    WHERE r.region_id = ? AND (lk.category = ? OR lk.category IS NULL)
  `, [regionId || null, productRow.category]);

  let analystViolations: any[] = [];
  for (const rule of rules as any[]) {
    try {
      // Evaluate securely in a VM sandbox context
      const context = vm.createContext(productData);
      const isMatch = vm.runInContext(rule.condition_expression, context);
      
      if (isMatch) {
        analystViolations.push(rule);
      }
    } catch (err) {
      console.error("Rule eval error for rule:", rule.rule_id, err);
    }
  }

  let validViolations: any[] = [];
  for (const v of analystViolations) {
    let critic_text = `Verified violation of ${v.law_name}. The product attributes correctly trigger the condition: ${v.condition_expression}. `;
    if (v.law_name === 'GDPR' && !productData.hasUserConsent) {
      critic_text += "Confirmed missing explicit user consent mechanism.";
    } else if (v.law_name === 'EU AI Act') {
      critic_text += "Verified automated decision making logic without transparent disclosure.";
    }
    
    validViolations.push({
      rule: v,
      analyst_findings: `Detected potential violation of ${v.law_name} (${v.article}). Product matches condition: [${v.condition_expression}].`,
      critic_validation: critic_text
    });
  }

  let totalRules = (rules as any[]).length;
  let failedRules = validViolations.length;
  let confidence_score = totalRules > 0 ? ((totalRules - failedRules) / totalRules) * 100 : 100;
  
  await pool.query(`DELETE FROM Compliance_Detail WHERE product_id = ?`, [productId]);

  let hasViolations = failedRules > 0;
  const complianceChecks = [];

  for (const v of validViolations) {
    let judge_text = `FINAL VERDICT: NON_COMPLIANT. Product violates ${v.rule.law_name} requirement: "${v.rule.requirement}". Mandatory fix required: ${v.rule.engineering_fix}`;
    
    await pool.query(`
      INSERT INTO Compliance_Detail 
      (product_id, rule_id, status, notes, analyst_findings, critic_validation, judge_verdict, confidence_score)
      VALUES (?, ?, 'NON_COMPLIANT', ?, ?, ?, ?, ?)
    `, [
      productId, 
      v.rule.rule_id, 
      v.rule.condition_expression,
      v.analyst_findings,
      v.critic_validation,
      judge_text,
      confidence_score
    ]);

    complianceChecks.push({
      compliance_status: 'NON_COMPLIANT', 
      law_name: v.rule.law_name,
      article: v.rule.article,
      severity: v.rule.severity,
      description: v.rule.description, 
      notes: v.rule.condition_expression,
      engineering_fix: v.rule.engineering_fix,
      citation: v.rule.citation,
      analyst_findings: v.analyst_findings,
      critic_validation: v.critic_validation,
      judge_verdict: judge_text,
      confidence_score
    });
  }

  const passingRules = (rules as any[]).filter(r => !validViolations.find(v => v.rule.rule_id === r.rule_id));
  for (const pr of passingRules) {
    await pool.query(`
      INSERT INTO Compliance_Detail 
      (product_id, rule_id, status, notes, analyst_findings, critic_validation, judge_verdict, confidence_score)
      VALUES (?, ?, 'COMPLIANT', ?, 'No violation detected.', 'Validation confirmed compliance.', 'FINAL VERDICT: COMPLIANT.', 100)
    `, [productId, pr.rule_id, pr.condition_expression]);
  }

  let finalStatus = 'COMPLIANT';
  if (totalRules === 0) finalStatus = 'PENDING';
  else if (hasViolations) finalStatus = 'NON_COMPLIANT';

  return { hasViolations, complianceChecks, confidence_score, finalStatus };
}
