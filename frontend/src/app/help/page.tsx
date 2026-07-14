"use client"

import React from 'react'
import { ShieldCheck, Database, ShoppingCart, BookOpen, Settings, ChevronRight, FileText, CheckCircle2 } from 'lucide-react'

export default function HelpPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12 animate-in fade-in duration-500">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-3">
          <ShieldCheck className="w-8 h-8 text-primary" />
          Aegis Compliance Platform
        </h1>
        <p className="text-muted-foreground text-lg">
          Commercial Deployment Documentation & System Guide
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="bg-surface border border-border rounded-xl p-6 shadow-sm">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
            <Settings className="w-5 h-5 text-primary" />
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-2">System Overview</h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Aegis is an enterprise-grade compliance operating system designed for manufacturers and distributors. 
            It provides a deterministic, real-time evaluation engine to guarantee that products sold in specific regions 
            meet all applicable statutory regulations (e.g., FDA, CE, EPA) before transactions are cleared.
          </p>
        </div>

        <div className="bg-surface border border-border rounded-xl p-6 shadow-sm">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
            <CheckCircle2 className="w-5 h-5 text-primary" />
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-2">Commercial Security</h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Every compliance check and rule modification is permanently logged for regulatory audits. 
            Aegis does not use AI to make pass/fail judgments, ensuring 100% auditability, zero hallucinations, 
            and total predictability—critical factors for commercial liability and enterprise trust.
          </p>
        </div>
      </div>

      <div className="bg-surface border border-border rounded-xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-border bg-muted/10">
          <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-primary" />
            Core Evaluation Workflow
          </h2>
        </div>
        <div className="p-6 space-y-6">
          <div className="flex gap-4">
            <div className="flex flex-col items-center">
              <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-sm font-bold text-foreground border border-border shrink-0">1</div>
              <div className="w-px h-full bg-border mt-2"></div>
            </div>
            <div className="pb-6">
              <h4 className="text-base font-semibold text-foreground mb-1">Regulation Ingestion (RKMS)</h4>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Through the Regulation Knowledge Management System (RKMS), compliance officers upload official legal PDFs. 
                Aegis utilizes LLMs solely to extract dense legal text and convert it into structured, deterministic JSON rules. 
                This eliminates ambiguity and establishes a rigid programmatic standard.
              </p>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="flex flex-col items-center">
              <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-sm font-bold text-foreground border border-border shrink-0">2</div>
              <div className="w-px h-full bg-border mt-2"></div>
            </div>
            <div className="pb-6">
              <h4 className="text-base font-semibold text-foreground mb-1">Canonical Product Mapping</h4>
              <p className="text-sm text-muted-foreground leading-relaxed">
                When new products are registered, unstructured metadata (like ingredients, voltage, age limits) is 
                normalized into a Canonical Data Model. This guarantees that apples-to-apples comparisons are made 
                against the structured rules.
              </p>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="flex flex-col items-center">
              <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-sm font-bold text-primary-foreground shadow-sm shrink-0">3</div>
            </div>
            <div>
              <h4 className="text-base font-semibold text-foreground mb-1">Deterministic Evaluation Engine</h4>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Aegis runs the canonical product data against the extracted JSON rules using a strict boolean logic engine. 
                This enforces compliance at scale, generating clear compliance reports for every registered SKU across all operational regions.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="group bg-surface border border-border rounded-xl p-6 shadow-sm hover:border-primary/30 transition-colors">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2 rounded-md bg-muted text-foreground group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
              <Database className="w-4 h-4" />
            </div>
            <h3 className="text-base font-semibold text-foreground">Product Ledger</h3>
          </div>
          <p className="text-sm text-muted-foreground leading-relaxed">
            The Product Ledger acts as the central source of truth for all SKUs. It tracks historical compliance states 
            and restricts the listing of non-compliant items. Admins can view detailed compliance breakdowns and active violations per product.
          </p>
        </div>

        <div className="group bg-surface border border-border rounded-xl p-6 shadow-sm hover:border-primary/30 transition-colors">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2 rounded-md bg-muted text-foreground group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
              <ShoppingCart className="w-4 h-4" />
            </div>
            <h3 className="text-base font-semibold text-foreground">Sales Analytics</h3>
          </div>
          <p className="text-sm text-muted-foreground leading-relaxed">
            The Sales Dashboard provides real-time monitoring of transactions. If a regulation changes and a product 
            becomes non-compliant, Aegis triggers alerts on affected sales pipelines immediately, preventing illicit distribution.
          </p>
        </div>
      </div>

    </div>
  )
}
