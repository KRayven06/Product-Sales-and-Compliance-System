"use client"

import React, { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ArrowLeft, Loader2, FileText, CheckCircle2, AlertCircle, RefreshCw, Download, Server, Cpu } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useToast } from "@/components/ui/toast"

export default function DocumentDebugPage() {
  const params = useParams()
  const documentId = params.id as string
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<any>(null)
  const [extracting, setExtracting] = useState(false)
  const [jsonLoading, setJsonLoading] = useState(false)
  const [jsonData, setJsonData] = useState<any>(null)
  const { toast } = useToast()

  const fetchDocument = async () => {
    try {
      setLoading(true)
      const res = await fetch(`/api/documents/${documentId}`).then(r => r.json())
      if (res.success) {
        setData(res.data)
      } else {
        setError(res.error || 'Failed to load document')
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load document')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (documentId) {
      fetchDocument()
    }
  }, [documentId])

  const handleExtract = async () => {
    try {
      setExtracting(true)
      const res = await fetch(`/api/documents/${documentId}/extract`, { method: 'POST' }).then(r => r.json())
      if (res.success) {
        toast({ title: "Extraction Completed", description: "Successfully extracted document text." })
        fetchDocument() // refresh
      } else {
        toast({ title: "Extraction Failed", description: res.error || "Unknown error", variant: "destructive" })
        fetchDocument() // refresh to show failed job
      }
    } catch (err: any) {
      toast({ title: "Extraction Failed", description: err.message, variant: "destructive" })
      fetchDocument() // refresh
    } finally {
      setExtracting(false)
    }
  }

  const handleViewJson = async () => {
    if (jsonData) {
      setJsonData(null) // toggle off
      return
    }
    
    try {
      setJsonLoading(true)
      const res = await fetch(`/api/documents/${documentId}/json`).then(r => r.json())
      if (res.success) {
        setJsonData(res.data)
      } else {
        toast({ title: "Failed to load JSON", description: res.error || "Unknown error", variant: "destructive" })
      }
    } catch (err: any) {
      toast({ title: "Failed to load JSON", description: err.message, variant: "destructive" })
    } finally {
      setJsonLoading(false)
    }
  }

  const handleDownloadJson = async () => {
    let jsonToDownload = jsonData;
    if (!jsonToDownload) {
      try {
        setJsonLoading(true)
        const res = await fetch(`/api/documents/${documentId}/json`).then(r => r.json())
        if (res.success) {
          jsonToDownload = res.data
        } else {
          toast({ title: "Failed to load JSON", description: res.error || "Unknown error", variant: "destructive" })
          return;
        }
      } catch (err: any) {
        toast({ title: "Failed to load JSON", description: err.message, variant: "destructive" })
        return;
      } finally {
        setJsonLoading(false)
      }
    }

    if (jsonToDownload) {
      const blob = new Blob([JSON.stringify(jsonToDownload, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `document_${documentId}_ocr.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    }
  }

  if (error) return (
    <div className="flex flex-col items-center justify-center h-[70vh] gap-4">
      <AlertCircle className="w-12 h-12 text-red-500" />
      <h2 className="text-xl font-bold">Failed to Load Document</h2>
      <p className="text-muted-foreground">{error}</p>
      <Button onClick={() => fetchDocument()}>Retry</Button>
    </div>
  )

  if (loading || !data) return (
    <div className="flex items-center justify-center min-h-[60vh]"><Loader2 className="w-10 h-10 text-primary animate-spin" /></div>
  )

  const { document: doc, jobs } = data
  const isExtracted = doc.ocr_status === 'COMPLETED'

  return (
    <div className="container mx-auto max-w-6xl space-y-6 p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <FileText className="w-8 h-8 text-primary" />
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">Document #{doc.document_id}</h1>
            <p className="text-sm text-muted-foreground">Original File: {doc.original_filename}</p>
          </div>
        </div>
        <Link href="/admin"><Button variant="outline" className="shadow-sm"><ArrowLeft className="w-4 h-4 mr-2" /> Admin Dashboard</Button></Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="bg-muted/10 border-b py-4">
            <CardTitle className="text-sm flex items-center gap-2"><Server className="w-4 h-4 text-primary" /> File Metadata</CardTitle>
          </CardHeader>
          <CardContent className="p-4 space-y-3">
            <div className="grid grid-cols-2 gap-2 text-sm">
              <span className="font-semibold text-muted-foreground">S3 Bucket:</span>
              <span className="break-all">{doc.s3_bucket || 'N/A'}</span>
              
              <span className="font-semibold text-muted-foreground">S3 Key:</span>
              <span className="break-all">{doc.s3_key || 'N/A'}</span>
              
              <span className="font-semibold text-muted-foreground">MIME Type:</span>
              <span>{doc.mime_type}</span>
              
              <span className="font-semibold text-muted-foreground">Size (Bytes):</span>
              <span>{doc.file_size}</span>
            </div>
            {doc.s3_url && (
              <Button variant="outline" className="w-full mt-2" onClick={() => window.open(doc.s3_url, '_blank')}>
                View Original File
              </Button>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="bg-muted/10 border-b py-4 flex flex-row items-center justify-between">
            <CardTitle className="text-sm flex items-center gap-2"><Cpu className="w-4 h-4 text-primary" /> OCR Status</CardTitle>
            <div className={`text-xs font-bold px-2 py-1 rounded-full uppercase
                ${doc.ocr_status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-700' : 
                  doc.ocr_status === 'FAILED' ? 'bg-red-100 text-red-700' : 
                  doc.ocr_status === 'IN_PROGRESS' ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-700'}
              `}>
              {doc.ocr_status}
            </div>
          </CardHeader>
          <CardContent className="p-4 space-y-4">
            <div className="grid grid-cols-2 gap-2 text-sm">
              <span className="font-semibold text-muted-foreground">Pages:</span>
              <span>{doc.page_count}</span>
              
              <span className="font-semibold text-muted-foreground">Blocks:</span>
              <span>{doc.blocks_count}</span>

              <span className="font-semibold text-muted-foreground">Tables:</span>
              <span>{doc.tables_count}</span>

              <span className="font-semibold text-muted-foreground">Avg Confidence:</span>
              <span className={doc.confidence_average && parseFloat(doc.confidence_average) > 90 ? 'text-emerald-600 font-bold' : ''}>
                {doc.confidence_average ? `${parseFloat(doc.confidence_average).toFixed(2)}%` : 'N/A'}
              </span>
            </div>

            <div className="flex items-center gap-2 mt-4">
              <Button onClick={handleExtract} disabled={extracting} className="flex-1">
                {extracting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <RefreshCw className="w-4 h-4 mr-2" />}
                {isExtracted ? 'Re-Extract Document' : 'Extract Document'}
              </Button>
              {isExtracted && (
                <Button variant="outline" onClick={handleDownloadJson} disabled={jsonLoading}>
                  {jsonLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Download className="w-4 h-4 mr-2" />}
                  Download JSON
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {isExtracted && (
        <Card>
          <CardHeader className="bg-muted/10 border-b py-4 flex flex-row items-center justify-between">
            <CardTitle className="text-sm flex items-center gap-2">Raw JSON Output</CardTitle>
            <Button variant="ghost" size="sm" onClick={handleViewJson}>
              {jsonData ? 'Hide JSON' : 'Load & View JSON'}
            </Button>
          </CardHeader>
          {jsonData && (
            <CardContent className="p-0 border-t">
              <pre className="p-4 bg-muted/30 text-xs overflow-auto max-h-[500px]">
                {JSON.stringify(jsonData, null, 2)}
              </pre>
            </CardContent>
          )}
        </Card>
      )}

      <Card>
        <CardHeader className="bg-muted/10 border-b py-4">
          <CardTitle className="text-sm flex items-center gap-2">Job History</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
           <div className="overflow-x-auto">
             <table className="w-full text-sm text-left">
               <thead className="text-xs text-muted-foreground bg-muted/5 border-b">
                 <tr>
                   <th className="px-4 py-3 font-semibold">Job ID</th>
                   <th className="px-4 py-3 font-semibold">Status</th>
                   <th className="px-4 py-3 font-semibold">Started At</th>
                   <th className="px-4 py-3 font-semibold">Duration (ms)</th>
                   <th className="px-4 py-3 font-semibold">Pages</th>
                   <th className="px-4 py-3 font-semibold">Error</th>
                 </tr>
               </thead>
               <tbody className="divide-y divide-border">
                 {jobs.length > 0 ? jobs.map((job: any) => (
                   <tr key={job.job_id} className="hover:bg-muted/5">
                     <td className="px-4 py-3 font-medium">#{job.job_id}</td>
                     <td className="px-4 py-3">
                       <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase
                         ${job.status === 'COMPLETED' ? 'bg-emerald-500/10 text-emerald-600' : 
                           job.status === 'FAILED' ? 'bg-red-500/10 text-red-600' : 'bg-amber-500/10 text-amber-600'}`}>
                         {job.status}
                       </span>
                     </td>
                     <td className="px-4 py-3 whitespace-nowrap">{new Date(job.started_at).toLocaleString()}</td>
                     <td className="px-4 py-3">{job.duration || '-'}</td>
                     <td className="px-4 py-3">{job.pages_processed || '-'}</td>
                     <td className="px-4 py-3 text-red-500 max-w-[200px] truncate" title={job.error_message}>
                       {job.error_message || '-'}
                     </td>
                   </tr>
                 )) : (
                   <tr>
                     <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">No OCR jobs found for this document.</td>
                   </tr>
                 )}
               </tbody>
             </table>
           </div>
        </CardContent>
      </Card>
    </div>
  )
}
