import React, { useEffect, useState } from 'react';
import { ComplianceReportDTO } from '@/types/complianceReport';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, ShieldCheck, ShieldAlert, AlertTriangle, Info, CheckCircle2, XCircle, FileText, Clock, FileSearch } from 'lucide-react';

export function ComplianceDashboard({ productId }: { productId: string }) {
  const [report, setReport] = useState<ComplianceReportDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/products/${productId}/compliance-report`)
      .then(r => r.json())
      .then(res => {
        if (res.success) {
          setReport(res.report);
        } else {
          setError(res.message);
        }
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [productId]);

  if (loading) return <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  if (error || !report) return <div className="p-12 text-center text-red-500">Error loading compliance intelligence: {error}</div>;

  const { executiveSummary, applicableRegulations, evaluatedRules, documents, timeline, cases } = report;
  
  const getStatusColor = (status: string) => {
    if (status === 'PASS' || status === 'COMPLIANT' || status === 'HEALTHY') return 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20';
    if (status === 'FAIL' || status === 'NON_COMPLIANT' || status === 'FAILED') return 'text-red-500 bg-red-500/10 border-red-500/20';
    if (status === 'WARNING' || status === 'PARTIALLY_COMPLIANT') return 'text-amber-500 bg-amber-500/10 border-amber-500/20';
    return 'text-slate-500 bg-slate-500/10 border-slate-500/20';
  };

  const getStatusIcon = (status: string) => {
    if (status === 'PASS' || status === 'COMPLIANT' || status === 'HEALTHY') return <CheckCircle2 className="w-4 h-4 text-emerald-500" />;
    if (status === 'FAIL' || status === 'NON_COMPLIANT' || status === 'FAILED') return <XCircle className="w-4 h-4 text-red-500" />;
    if (status === 'WARNING' || status === 'PARTIALLY_COMPLIANT') return <AlertTriangle className="w-4 h-4 text-amber-500" />;
    return <Info className="w-4 h-4 text-slate-500" />;
  };

  return (
    <div className="space-y-6">
      {/* 1. Executive Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="md:col-span-1">
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Compliance Score</CardTitle></CardHeader>
          <CardContent>
            <div className="text-4xl font-black">{executiveSummary.score}%</div>
            <div className={`mt-1 text-xs font-semibold px-2 py-0.5 rounded-full inline-block ${getStatusColor(executiveSummary.status)}`}>
              {executiveSummary.status.replace('_', ' ')}
            </div>
          </CardContent>
        </Card>
        <Card className="md:col-span-3">
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Evaluation Metrics</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-4 gap-4">
             <div><div className="text-2xl font-bold">{executiveSummary.rulesEvaluated}</div><div className="text-xs text-muted-foreground">Rules Evaluated</div></div>
             <div><div className="text-2xl font-bold text-emerald-500">{executiveSummary.passedCount}</div><div className="text-xs text-muted-foreground">Passed</div></div>
             <div><div className="text-2xl font-bold text-red-500">{executiveSummary.failedCount}</div><div className="text-xs text-muted-foreground">Failed</div></div>
             <div><div className="text-2xl font-bold text-amber-500">{executiveSummary.warningsCount}</div><div className="text-xs text-muted-foreground">Warnings</div></div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column */}
        <div className="space-y-6 lg:col-span-1">
          {/* 2. Applicable Regulations */}
          <Card>
            <CardHeader className="bg-muted/30 border-b py-3"><CardTitle className="text-sm">Applicable Regulations</CardTitle></CardHeader>
            <CardContent className="p-0">
              {applicableRegulations.length > 0 ? (
                <ul className="divide-y">
                  {applicableRegulations.map((reg, i) => (
                    <li key={i} className="p-4 text-sm">
                      <div className="font-semibold">{reg.regulationName}</div>
                      <div className="text-xs text-muted-foreground mt-1">{reg.domainName} · {reg.regionName}</div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="p-8 text-center text-muted-foreground text-sm">
                  <ShieldCheck className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  No Applicable Regulations
                </div>
              )}
            </CardContent>
          </Card>

          {/* 3. Document Intelligence */}
          <Card>
            <CardHeader className="bg-muted/30 border-b py-3"><CardTitle className="text-sm">Document Intelligence</CardTitle></CardHeader>
            <CardContent className="p-0">
              {documents.length > 0 ? (
                <ul className="divide-y">
                  {documents.map((doc, i) => (
                    <li key={i} className="p-4 text-sm space-y-2">
                      <div className="flex items-start justify-between">
                        <div className="font-semibold flex items-center gap-2">
                          {getStatusIcon(doc.status)} {doc.documentName}
                        </div>
                        {doc.ocrConfidence !== null && (
                          <div className={`px-2 py-0.5 rounded-full text-xs font-semibold border ${doc.ocrConfidence < 80 ? 'border-amber-500 text-amber-600 bg-amber-500/10' : 'border-emerald-500 text-emerald-600 bg-emerald-500/10'}`}>
                            OCR: {doc.ocrConfidence}%
                          </div>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground">Type: {doc.documentType} · Pages: {doc.pageCount}</div>
                      {doc.warnings && doc.warnings.length > 0 && (
                        <div className="mt-2 text-xs text-red-500 font-medium bg-red-500/10 p-2 rounded flex items-start gap-1">
                          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                          <div className="flex flex-col gap-1">
                            {doc.warnings.map((w, idx) => <span key={idx}>{w}</span>)}
                          </div>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="p-4 text-center text-sm text-muted-foreground">No evidence documents found.</div>
              )}
            </CardContent>
          </Card>

          {/* 4. Timeline */}
          <Card>
            <CardHeader className="bg-muted/30 border-b py-3"><CardTitle className="text-sm">Compliance Timeline</CardTitle></CardHeader>
            <CardContent className="p-4">
              <div className="h-[300px] overflow-y-auto pr-4">
                <div className="space-y-4">
                  {timeline.map((event, i) => (
                    <div key={i} className="flex gap-3">
                      <div className="mt-0.5"><Clock className="w-4 h-4 text-muted-foreground" /></div>
                      <div>
                        <div className="text-sm font-medium">{event.title}</div>
                        <div className="text-xs text-muted-foreground">{new Date(event.date).toLocaleString()}</div>
                        <div className="text-xs mt-1">{event.description}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Rule Execution & Traceability */}
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader className="bg-muted/30 border-b py-3 flex flex-row items-center justify-between">
              <CardTitle className="text-sm">Rule Evaluation Breakdown</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {evaluatedRules.length > 0 ? (
                <ul className="divide-y">
                  {evaluatedRules.map((rule, i) => (
                    <li key={i} className="p-5 space-y-4">
                      {/* Rule Header */}
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="font-bold text-base">{rule.ruleName}</div>
                          <div className="text-xs text-muted-foreground mt-0.5">{rule.regulationName}</div>
                        </div>
                        <div className="flex items-center gap-2">
                           <div className={`px-2 py-0.5 rounded-full text-xs font-semibold border ${rule.severity === 'CRITICAL' ? 'border-red-500 text-red-600 bg-red-500/10' : 'border-amber-500 text-amber-600 bg-amber-500/10'}`}>
                             {rule.severity}
                           </div>
                           <div className={`px-2 py-1 rounded text-xs font-bold border uppercase flex items-center gap-1 ${getStatusColor(rule.status)}`}>
                             {getStatusIcon(rule.status)} {rule.status}
                           </div>
                        </div>
                      </div>

                      {/* Score & Traceability Flow */}
                      <div className="bg-muted/20 rounded-lg p-3 text-sm">
                         <div className="flex items-center gap-2 mb-2 text-xs font-bold text-muted-foreground uppercase tracking-wider">
                           <FileSearch className="w-3 h-3" /> Evidence Traceability
                         </div>
                         <div className="grid grid-cols-5 gap-2 text-xs">
                           <div className="col-span-1 border-r pr-2">
                             <div className="text-muted-foreground mb-1">Requirement</div>
                             <div className="font-medium truncate" title={rule.traceability.requirementName}>{rule.traceability.requirementName}</div>
                           </div>
                           <div className="col-span-1 border-r px-2">
                             <div className="text-muted-foreground mb-1">Evidence Used</div>
                             <div className="font-medium truncate" title={rule.evidenceUsed.join(', ')}>{rule.evidenceUsed.join(', ') || 'None'}</div>
                           </div>
                           <div className="col-span-2 border-r px-2">
                             <div className="text-muted-foreground mb-1">OCR Match / Validation</div>
                             <div className="font-mono text-[10px] bg-background p-1 rounded truncate border" title={rule.matchedOcrSnippet || rule.traceability.actualValue || 'No Match'}>
                               {rule.matchedOcrSnippet || rule.traceability.actualValue || 'No Match'}
                             </div>
                           </div>
                           <div className="col-span-1 pl-2">
                             <div className="text-muted-foreground mb-1">Score</div>
                             <div className="font-bold text-emerald-600">+{rule.scoreContribution} pts</div>
                           </div>
                         </div>
                      </div>

                      {/* Fail Reason & Recommendation */}
                      {(rule.status === 'FAIL' || rule.status === 'WARNING') && (
                        <div className="grid grid-cols-2 gap-4 mt-3">
                          <div className="bg-red-500/5 border border-red-500/10 p-3 rounded-lg">
                            <div className="text-xs font-bold text-red-600 mb-1">Reason</div>
                            <div className="text-sm font-medium">{rule.reason}</div>
                          </div>
                          <div className="bg-amber-500/5 border border-amber-500/10 p-3 rounded-lg">
                            <div className="text-xs font-bold text-amber-600 mb-1">Recommendation</div>
                            <div className="text-sm font-medium">{rule.recommendation || 'Review rule documentation.'}</div>
                          </div>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="p-12 text-center text-muted-foreground">
                  <ShieldCheck className="w-12 h-12 mx-auto mb-3 opacity-20" />
                  No rules evaluated (NOT_APPLICABLE)
                </div>
              )}
            </CardContent>
          </Card>
        </div>

      </div>
    </div>
  );
}
