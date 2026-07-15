import React, { useEffect, useRef } from 'react';
import { X, ShieldCheck, Database, ShoppingCart, BookOpen, Settings } from 'lucide-react';

export function HelpModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (modalRef.current && !modalRef.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener('keydown', handleEsc);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleEsc);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        ref={modalRef}
        className="w-full max-w-4xl max-h-[85vh] bg-surface border border-border rounded-xl shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom-4 duration-300"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-muted/10 shrink-0">
          <div>
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-primary" />
              Aegis Compliance Platform Guide
            </h2>
            <p className="text-sm text-muted-foreground mt-0.5">Commercial Deployment Documentation</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          
          <section>
            <h3 className="text-base font-semibold text-foreground mb-3 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-primary" />
              System Overview
            </h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Aegis is an enterprise-grade compliance operating system designed for manufacturers and distributors. 
              It provides a deterministic, real-time evaluation engine to guarantee that products sold in specific regions 
              meet all applicable statutory regulations (e.g., FDA, CE, EPA) before transactions are cleared.
            </p>
          </section>

          <section>
            <h3 className="text-base font-semibold text-foreground mb-3 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-emerald-500" />
              How Compliance Evaluation Works
            </h3>
            <div className="space-y-4">
              <div className="bg-muted/30 p-4 rounded-lg border border-border">
                <h4 className="text-sm font-semibold text-foreground mb-1">1. Regulation Ingestion (RKMS)</h4>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Through the Regulation Knowledge Management System (RKMS), compliance officers upload official legal PDFs. 
                  Aegis utilizes LLMs (Large Language Models) to extract dense legal text and convert it into structured, 
                  deterministic JSON rules. This eliminates ambiguity and establishes a rigid programmatic standard.
                </p>
              </div>
              <div className="bg-muted/30 p-4 rounded-lg border border-border">
                <h4 className="text-sm font-semibold text-foreground mb-1">2. Canonical Product Mapping</h4>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  When new products are registered, unstructured metadata (like ingredients, voltage, age limits) is 
                  normalized into a Canonical Data Model. This guarantees that apples-to-apples comparisons are made 
                  against the structured rules.
                </p>
              </div>
              <div className="bg-muted/30 p-4 rounded-lg border border-border">
                <h4 className="text-sm font-semibold text-foreground mb-1">3. Deterministic Evaluation Engine</h4>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Aegis does not use AI to make pass/fail judgments. Instead, it runs the canonical product data against 
                  the extracted JSON rules using a strict boolean logic engine. This ensures 100% auditability and zero hallucinations, 
                  which is critical for commercial liability.
                </p>
              </div>
            </div>
          </section>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <section className="bg-surface border border-border rounded-lg p-5">
              <h3 className="text-sm font-semibold text-foreground mb-2 flex items-center gap-2">
                <Database className="w-4 h-4 text-blue-500" />
                Product Ledger
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                The Product Ledger acts as the central source of truth for all SKUs. It tracks historical compliance states 
                and restricts the listing of non-compliant items. Click on any product to view its detailed compliance breakdown 
                and active violations.
              </p>
            </section>

            <section className="bg-surface border border-border rounded-lg p-5">
              <h3 className="text-sm font-semibold text-foreground mb-2 flex items-center gap-2">
                <ShoppingCart className="w-4 h-4 text-amber-500" />
                Sales Analytics
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                The Sales Dashboard provides real-time monitoring of transactions. If a regulation changes and a product 
                becomes non-compliant, Aegis triggers alerts on affected sales pipelines immediately, preventing illicit distribution.
              </p>
            </section>
          </div>

          <section>
            <h3 className="text-base font-semibold text-foreground mb-3 flex items-center gap-2">
              <Settings className="w-4 h-4 text-purple-500" />
              Commercial Deployment & Security
            </h3>
            <ul className="text-sm text-muted-foreground space-y-2 list-disc pl-5">
              <li><strong>Audit Trails:</strong> Every compliance check and rule modification is permanently logged for regulatory audits.</li>
              <li><strong>Role-Based Access:</strong> Only authorized Compliance Officers can approve deterministic rules in the RKMS.</li>
              <li><strong>API Integration:</strong> Built with a RESTful backend to easily integrate with existing ERP systems (e.g., SAP, Oracle).</li>
            </ul>
          </section>
          
        </div>

        <div className="px-6 py-4 border-t border-border bg-muted/10 shrink-0 flex justify-end">
          <button 
            onClick={onClose}
            className="px-6 py-2 bg-primary text-primary-foreground font-medium rounded-md hover:bg-primary/90 transition-colors"
          >
            Acknowledge
          </button>
        </div>
      </div>
    </div>
  );
}
