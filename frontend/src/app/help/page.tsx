"use client"

import React from 'react'
import { 
  ShieldCheck, Database, ShoppingCart, BookOpen, Settings, CheckCircle2, 
  FileText, Activity, AlertTriangle, Briefcase, FileSearch, Scale 
} from 'lucide-react'

export default function HelpPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12 animate-in fade-in duration-500">
      
      {/* Hero Section */}
      <div className="flex flex-col gap-2 border-b border-border pb-6">
        <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-3">
          Aegis Compliance
        </h1>
        <p className="text-muted-foreground text-lg leading-relaxed">
          The enterprise-grade operating system designed to automate regulatory adherence, streamline product registration, and guarantee deterministic compliance for commercial operations.
        </p>
      </div>

      {/* Introduction */}
      <div className="bg-surface border border-border rounded-xl p-6 shadow-sm">
        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
          <Settings className="w-5 h-5 text-primary" />
        </div>
        <h3 className="text-lg font-semibold text-foreground mb-2">Platform Philosophy</h3>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Aegis bridges the gap between unstructured legal requirements and rigid commercial operations. By combining the natural language processing capabilities of Large Language Models (LLMs) with a strictly deterministic Boolean logic engine, Aegis ensures zero hallucinations in compliance enforcement. It guarantees that products sold in specific regions meet all applicable statutory regulations (e.g., FDA, CE, EPA) before any transactions are cleared, safeguarding your enterprise against regulatory liability.
        </p>
      </div>

      {/* Core Subsystems */}
      <div className="space-y-6">
        <h2 className="text-2xl font-bold tracking-tight text-foreground">Core Subsystems</h2>
        <div className="grid gap-6 md:grid-cols-2">
          
          <div className="bg-surface border border-border rounded-xl p-6 shadow-sm">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
              <BookOpen className="w-5 h-5 text-primary" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">RKMS (Regulation System)</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              The Regulation Knowledge Management System ingests official legal PDFs. It extracts complex statutory text and normalizes it into programmatic, deterministic JSON rules.
            </p>
          </div>

          <div className="bg-surface border border-border rounded-xl p-6 shadow-sm">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
              <Database className="w-5 h-5 text-primary" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">Product Canonicalization</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Maintains the Product Ledger. All unstructured product metadata (ingredients, hardware specs) is mapped into a strict Canonical Data Model for apples-to-apples comparisons.
            </p>
          </div>

          <div className="bg-surface border border-border rounded-xl p-6 shadow-sm">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
              <Activity className="w-5 h-5 text-primary" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">Evaluation Engine</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              A high-performance boolean logic processor that evaluates canonical product data against RKMS rules. Generates binary compliance states (Pass/Fail) without AI ambiguity.
            </p>
          </div>

          <div className="bg-surface border border-border rounded-xl p-6 shadow-sm">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
              <AlertTriangle className="w-5 h-5 text-primary" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">Case Management</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              When violations are detected, automated compliance cases are spawned. Officers can review missing evidence, communicate with vendors, and resolve blocks.
            </p>
          </div>

          <div className="bg-surface border border-border rounded-xl p-6 shadow-sm">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
              <ShoppingCart className="w-5 h-5 text-primary" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">Transaction Governance</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Real-time monitoring of commercial pipelines. Products with active violations or expired compliance states are immediately flagged, preventing illicit distribution.
            </p>
          </div>

          <div className="bg-surface border border-border rounded-xl p-6 shadow-sm">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
              <FileSearch className="w-5 h-5 text-primary" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">Evidence & Audit Trace</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Every evaluation maintains a cryptographic and historical trace. Uploaded documents are securely hashed, and all rule executions are permanently logged for regulatory audits.
            </p>
          </div>
        </div>
      </div>

      {/* Workflow Section */}
      <div className="bg-surface border border-border rounded-xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-border bg-muted/10">
          <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-primary" />
            End-to-End Operational Workflow
          </h2>
        </div>
        <div className="p-6 space-y-6">
          <div className="flex gap-4">
            <div className="flex flex-col items-center">
              <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-sm font-bold text-foreground border border-border shrink-0">1</div>
              <div className="w-px h-full bg-border mt-2"></div>
            </div>
            <div className="pb-6">
              <h4 className="text-base font-semibold text-foreground mb-1 flex items-center gap-2">
                Policy Ingestion & Structuring
              </h4>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Legal teams upload regulatory frameworks (e.g., FDA Title 21). The AI-assisted RKMS parses the dense legalese into discrete requirements (e.g., "Must have Schedule H Warning"). These draft rules are verified by human compliance officers before being committed to the active rule repository.
              </p>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="flex flex-col items-center">
              <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-sm font-bold text-foreground border border-border shrink-0">2</div>
              <div className="w-px h-full bg-border mt-2"></div>
            </div>
            <div className="pb-6">
              <h4 className="text-base font-semibold text-foreground mb-1 flex items-center gap-2">
                Product Registration
              </h4>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Vendors or internal teams register a new product. They input basic metadata, answer domain-specific questionnaires (e.g., active ingredients for healthcare), and upload mandatory evidence documents (e.g., lab test reports).
              </p>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="flex flex-col items-center">
              <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-sm font-bold text-primary-foreground shadow-sm shrink-0">3</div>
            </div>
            <div>
              <h4 className="text-base font-semibold text-foreground mb-1 flex items-center gap-2">
                Deterministic Execution & Remediation
              </h4>
              <p className="text-sm text-muted-foreground leading-relaxed">
                The Compliance Engine executes the active rules against the product. If violations occur, the product is blocked and a compliance case is opened automatically. Once missing evidence is provided or data is corrected, the engine re-evaluates the product until full clearance is achieved.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Technical Capabilities & Tracking */}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="bg-surface border border-border rounded-xl p-6 shadow-sm">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
            <FileText className="w-5 h-5 text-primary" />
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-2">Core Technical Capabilities</h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Aegis integrates deeply with AWS Textract to parse text from uploaded certificates, PDFs, and images. It then runs heuristic compliance validation by scanning the extracted text against the registered product name and required certificate criteria to determine a pass/fail status. All evidence is securely stored and linked to the specific product profile.
          </p>
        </div>

        <div className="bg-surface border border-border rounded-xl p-6 shadow-sm">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
            <Activity className="w-5 h-5 text-primary" />
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-2">Dashboard & Pipeline Tracking</h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            The Aegis Dashboard provides clear pipeline visibility, allowing you to monitor the real-time compliance status (Pending, Approved, Rejected) of all registered products in a centralized view. This ensures sales readiness by guaranteeing that only products which have passed automated compliance checks are cleared for the sales pipeline.
          </p>
        </div>
      </div>
      
    </div>
  )
}

