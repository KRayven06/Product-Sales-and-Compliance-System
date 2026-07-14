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
    if (status === 'PASS' || status === 'COMPLIANT' || status === 'HEALTHY') return 'text-success bg-success/10 border-success/20';
    if (status === 'FAIL' || status === 'NON_COMPLIANT' || status === 'FAILED') return 'text-destructive bg-destructive/10 border-destructive/20';
    if (status === 'WARNING' || status === 'PARTIALLY_COMPLIANT') return 'text-warning bg-warning/10 border-warning/20';
    return 'text-muted-foreground bg-muted/10 border-border';
  };

  const getStatusIcon = (status: string) => {
    if (status === 'PASS' || status === 'COMPLIANT' || status === 'HEALTHY') return <CheckCircle2 className="w-4 h-4 text-success" />;
    if (status === 'FAIL' || status === 'NON_COMPLIANT' || status === 'FAILED') return <XCircle className="w-4 h-4 text-destructive" />;
    if (status === 'WARNING' || status === 'PARTIALLY_COMPLIANT') return <AlertTriangle className="w-4 h-4 text-warning" />;
    return <Info className="w-4 h-4 text-muted-foreground" />;
  };

  return (
    <div className="space-y-8">
      {/* 1. Executive Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="md:col-span-1 border-border/50 shadow-sm bg-surface">
          <CardHeader className="pb-2 border-b border-border/30"><CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Compliance Score</CardTitle></CardHeader>
          <CardContent className="pt-6">
            <div className="text-5xl font-light tracking-tighter">{executiveSummary.score}<span className="text-2xl text-muted-foreground">%</span></div>
            <div className={`mt-4 text-xs font-semibold px-2.5 py-1 rounded border inline-flex items-center gap-1.5 ${getStatusColor(executiveSummary.status)}`}>
              {getStatusIcon(executiveSummary.status)} {executiveSummary.status.replace('_', ' ')}
            </div>
          </CardContent>
        </Card>
        <Card className="md:col-span-3 border-border/50 shadow-sm bg-surface flex flex-col">
          <CardHeader className="pb-2 border-b border-border/30"><CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Evaluation Metrics</CardTitle></CardHeader>
          <CardContent className="pt-8 grid grid-cols-4 gap-8 flex-1">
             <div><div className="text-3xl font-light">{executiveSummary.rulesEvaluated}</div><div className="text-xs font-medium text-muted-foreground uppercase tracking-wider mt-1">Rules Evaluated</div></div>
             <div><div className="text-3xl font-light text-success">{executiveSummary.passedCount}</div><div className="text-xs font-medium text-muted-foreground uppercase tracking-wider mt-1">Passed</div></div>
             <div><div className="text-3xl font-light text-destructive">{executiveSummary.failedCount}</div><div className="text-xs font-medium text-muted-foreground uppercase tracking-wider mt-1">Failed</div></div>
             <div><div className="text-3xl font-light text-warning">{executiveSummary.warningsCount}</div><div className="text-xs font-medium text-muted-foreground uppercase tracking-wider mt-1">Warnings</div></div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column */}
        <div className="space-y-6 lg:col-span-1">
          {/* 2. Applicable Regulations */}
          <Card className="border-border/50 shadow-sm bg-surface">
            <CardHeader className="bg-transparent border-b border-border/30 p-6"><CardTitle className="text-sm font-semibold">Applicable Regulations</CardTitle></CardHeader>
            <CardContent className="p-0">
              {applicableRegulations.length > 0 ? (
                <ul className="divide-y divide-border/30">
                  {applicableRegulations.map((reg, i) => (
                    <li key={i} className="p-6 text-sm hover:bg-muted/10 transition-colors">
                      <div className="font-semibold text-foreground">{reg.regulationName}</div>
                      <div className="text-xs text-muted-foreground mt-1.5 font-medium">{reg.domainName} · {reg.regionName}</div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="p-10 text-center text-muted-foreground text-sm">
                  <ShieldCheck className="w-10 h-10 mx-auto mb-3 text-muted-foreground/30" />
                  No Applicable Regulations
                </div>
              )}
            </CardContent>
          </Card>

          {/* 3. Document Intelligence */}
          <Card className="border-border/50 shadow-sm bg-surface">
            <CardHeader className="bg-transparent border-b border-border/30 p-6"><CardTitle className="text-sm font-semibold">Document Intelligence</CardTitle></CardHeader>
            <CardContent className="p-0">
              {documents.length > 0 ? (
                <ul className="divide-y divide-border/30">
                  {documents.map((doc, i) => (
                    <li key={i} className="p-6 text-sm space-y-3 hover:bg-muted/10 transition-colors">
                      <div className="flex items-start justify-between gap-4">
                        <div className="font-semibold flex items-start gap-3">
                          <div className="mt-0.5">{getStatusIcon(doc.status)}</div>
                          <span className="text-foreground leading-tight break-all">{doc.documentName}</span>
                        </div>
                        {doc.ocrConfidence !== null && (
                          <div className={`px-2.5 py-1 rounded-full text-[10px] font-bold border whitespace-nowrap ${doc.ocrConfidence < 80 ? 'border-warning/30 text-warning bg-warning/10' : 'border-success/30 text-success bg-success/10'}`}>
                            OCR: {doc.ocrConfidence}%
                          </div>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground font-medium ml-7">Type: {doc.documentType} · Pages: {doc.pageCount}</div>
                      {doc.warnings && doc.warnings.length > 0 && (
                        <div className="mt-3 ml-7 text-xs text-destructive font-medium bg-destructive/[0.03] border-l-2 border-destructive p-3 flex items-start gap-2 rounded-r-md">
                          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                          <div className="flex flex-col gap-1.5">
                            {doc.warnings.map((w, idx) => <span key={idx} className="leading-snug">{w}</span>)}
                          </div>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="p-10 text-center text-sm text-muted-foreground">No evidence documents found.</div>
              )}
            </CardContent>
          </Card>

        </div>

        {/* Right Column: Rule Execution & Traceability */}
        <div className="space-y-6 lg:col-span-2">
          <Card className="border-border/50 shadow-sm bg-surface">
            <CardHeader className="bg-transparent border-b border-border/30 p-6 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-semibold">Rule Evaluation Breakdown</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {evaluatedRules.length > 0 ? (
                <ul className="divide-y divide-border/30">
                  {evaluatedRules.map((rule, i) => (
                    <li key={i} className="p-8 space-y-6 hover:bg-muted/5 transition-colors">
                      {/* Rule Header */}
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                        <div>
                          <div className="font-bold text-lg text-foreground">{rule.ruleName}</div>
                          <div className="text-sm font-medium text-muted-foreground mt-1">{rule.regulationName}</div>
                        </div>
                        <div className="flex items-center gap-3">
                           <div className={`px-2.5 py-1 rounded text-xs font-bold uppercase border tracking-wider ${rule.severity === 'CRITICAL' ? 'border-destructive/30 text-destructive bg-destructive/10' : 'border-warning/30 text-warning bg-warning/10'}`}>
                             {rule.severity}
                           </div>
                           <div className={`px-2.5 py-1 rounded text-xs font-bold uppercase border tracking-wider flex items-center gap-1.5 ${getStatusColor(rule.status)}`}>
                             {getStatusIcon(rule.status)} {rule.status}
                           </div>
                        </div>
                      </div>

                      {/* Score & Traceability Flow */}
                      <div className="bg-background rounded-xl p-5 text-sm border border-border/50 shadow-sm">
                         <div className="flex items-center gap-2 mb-4 text-xs font-bold text-muted-foreground uppercase tracking-widest">
                           <FileSearch className="w-3.5 h-3.5" /> Evidence Traceability
                         </div>
                         <div className="grid grid-cols-1 sm:grid-cols-5 gap-4 sm:gap-6 text-sm">
                           <div className="col-span-1 sm:border-r border-border/50 sm:pr-4">
                             <div className="text-[10px] uppercase font-bold text-muted-foreground mb-1.5 tracking-wider">Requirement</div>
                             <div className="font-medium text-foreground line-clamp-2" title={rule.traceability.requirementName}>{rule.traceability.requirementName}</div>
                           </div>
                           <div className="col-span-1 sm:border-r border-border/50 sm:pr-4">
                             <div className="text-[10px] uppercase font-bold text-muted-foreground mb-1.5 tracking-wider">Evidence Used</div>
                             <div className="font-medium text-foreground line-clamp-2 break-all" title={rule.evidenceUsed.join(', ')}>{rule.evidenceUsed.join(', ') || 'None'}</div>
                           </div>
                           <div className="col-span-2 sm:border-r border-border/50 sm:pr-4">
                             <div className="text-[10px] uppercase font-bold text-muted-foreground mb-1.5 tracking-wider">OCR Validation / Snippet</div>
                             <div className="font-mono text-xs bg-muted/30 p-2 rounded-md border border-border/50 line-clamp-2 text-muted-foreground break-all" title={rule.matchedOcrSnippet || rule.traceability.actualValue || 'No Match'}>
                               {rule.matchedOcrSnippet || rule.traceability.actualValue || 'No Match'}
                             </div>
                           </div>
                           <div className="col-span-1">
                             <div className="text-[10px] uppercase font-bold text-muted-foreground mb-1.5 tracking-wider">Score</div>
                             <div className="font-bold text-success text-base">+{rule.scoreContribution} pts</div>
                           </div>
                         </div>
                      </div>

                      {/* Fail Reason & Recommendation */}
                      {(rule.status === 'FAIL' || rule.status === 'WARNING') && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                          <div className="bg-destructive/[0.02] border-l-2 border-destructive p-4 rounded-r-xl">
                            <div className="text-[10px] font-bold text-destructive uppercase tracking-widest mb-2 flex items-center gap-2">
                              <XCircle className="w-3.5 h-3.5" /> Violation Reason
                            </div>
                            <div className="text-sm font-medium text-foreground leading-relaxed">{rule.reason}</div>
                          </div>
                          <div className="bg-warning/[0.02] border-l-2 border-warning p-4 rounded-r-xl">
                            <div className="text-[10px] font-bold text-warning uppercase tracking-widest mb-2 flex items-center gap-2">
                              <AlertTriangle className="w-3.5 h-3.5" /> Recommended Action
                            </div>
                            <div className="text-sm font-medium text-foreground leading-relaxed">{rule.recommendation || 'Review rule documentation.'}</div>
                          </div>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="p-16 text-center text-muted-foreground">
                  <ShieldCheck className="w-16 h-16 mx-auto mb-4 opacity-20" />
                  <p className="font-medium text-lg">No Rules Evaluated</p>
                  <p className="text-sm mt-1">This product currently falls outside mapped compliance domains.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

      </div>
    </div>
  );
}
