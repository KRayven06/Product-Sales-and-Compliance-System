"use client"

import React, { useState, useEffect } from 'react'
import { Upload, FileText, CheckCircle, Clock, BookOpen, Server, Layers } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"
import { useToast } from "@/components/ui/toast"
import { SemanticIndicator } from "@/components/ui/semantic-indicator"

export default function RkmsAdminPage() {
  const [drafts, setDrafts] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const { success, error } = useToast()

  const [domainId, setDomainId] = useState('1')
  const [regionId, setRegionId] = useState('1')
  const [regulationName, setRegulationName] = useState('')
  const [versionString, setVersionString] = useState('')

  useEffect(() => {
    fetchDrafts()
  }, [])

  const fetchDrafts = async () => {
    try {
      const res = await fetch('/api/rkms/drafts')
      const data = await res.json()
      if (data.success) {
        setDrafts(data.data)
      }
    } catch (err) {
      console.error(err)
    }
  }

  const handleIngest = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await fetch('/api/rkms/ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domainId, regionId, regulationName, versionString })
      })
      const data = await res.json()
      if (data.success) {
        success('Ingestion Started', 'Regulation PDF uploaded and sent to Knowledge Extraction.')
        fetchDrafts()
      } else {
        error('Ingestion Failed', data.error)
      }
    } catch (err) {
      error('Error', 'Failed to communicate with ingestion pipeline.')
    } finally {
      setLoading(false)
    }
  }

  const handleApprove = async (draftId: number) => {
    try {
      const res = await fetch(`/api/rkms/approve/${draftId}`, { method: 'POST' })
      const data = await res.json()
      if (data.success) {
        success('Published', 'Regulation successfully published to RKMS Rule Engine.')
        fetchDrafts()
      } else {
        error('Publishing Failed', data.error)
      }
    } catch (err) {
      error('Error', 'Failed to approve draft.')
    }
  }

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-100 flex items-center gap-3">
          <BookOpen className="w-8 h-8 text-primary" />
          Regulation Knowledge Management (RKMS)
        </h1>
        <p className="text-slate-400 mt-2">
          Ingest official regulation PDFs, extract structured rules via LLM, and publish to the deterministic rule engine.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader>
            <CardTitle className="text-slate-200 flex items-center gap-2">
              <Upload className="w-5 h-5 text-blue-400" />
              Ingest New Regulation
            </CardTitle>
            <CardDescription className="text-slate-400">
              Upload an official PDF to extract sections, clauses, and structured rules.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleIngest} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-slate-300">Domain ID (1=Health, 2=Food, 3=Fintech, 4=SaaS)</Label>
                  <Input value={domainId} onChange={e => setDomainId(e.target.value)} required className="bg-slate-800 border-slate-700 text-white" />
                </div>
                <div className="space-y-2">
                  <Label className="text-slate-300">Region ID (1=India, 2=USA, 3=Europe)</Label>
                  <Input value={regionId} onChange={e => setRegionId(e.target.value)} required className="bg-slate-800 border-slate-700 text-white" />
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-slate-300">Regulation Name</Label>
                <Input value={regulationName} onChange={e => setRegulationName(e.target.value)} required placeholder="e.g. GDPR, DPDP" className="bg-slate-800 border-slate-700 text-white" />
              </div>
              <div className="space-y-2">
                <Label className="text-slate-300">Version String</Label>
                <Input value={versionString} onChange={e => setVersionString(e.target.value)} required placeholder="e.g. 2024.1" className="bg-slate-800 border-slate-700 text-white" />
              </div>
              <div className="space-y-2">
                <Label className="text-slate-300">Official PDF</Label>
                <Input type="file" required className="bg-slate-800 border-slate-700 text-white cursor-pointer" />
              </div>
              <Button type="submit" disabled={loading} className="w-full">
                {loading ? 'Extracting via AI...' : 'Upload & Extract Knowledge'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="bg-slate-900 border-slate-800">
          <CardHeader>
            <CardTitle className="text-slate-200 flex items-center gap-2">
              <Clock className="w-5 h-5 text-yellow-400" />
              Pending Drafts for Review
            </CardTitle>
            <CardDescription className="text-slate-400">
              Review AI-extracted rules before publishing them to the live compliance engine.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {drafts.length === 0 ? (
              <div className="text-center py-12 text-slate-500">
                <Layers className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No pending drafts.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {drafts.map((draft) => (
                  <div key={draft.draft_id} className="p-4 rounded-lg bg-slate-800/50 border border-slate-700 flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold text-white">{draft.regulation_name} <span className="text-sm font-normal text-slate-400">v{draft.version_string}</span></h3>
                      <p className="text-sm text-slate-400 mt-1 flex items-center gap-2">
                        <SemanticIndicator status="PENDING" />
                        Awaiting Admin Approval
                      </p>
                    </div>
                    <Button onClick={() => handleApprove(draft.draft_id)} variant="outline" className="border-green-500 text-green-400 hover:bg-green-500 hover:text-white">
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Approve & Publish
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
