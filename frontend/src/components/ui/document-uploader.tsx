"use client"

import React, { useRef, useState } from 'react'
import { UploadCloud, File, X, RefreshCw, CheckCircle2, AlertCircle, Loader2, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface DocumentUploaderProps {
  documentType: string;
  isMandatory?: boolean;
  onUploadComplete: (data: any) => void;
  onRemove: () => void;
}

export function DocumentUploader({ documentType, isMandatory, onUploadComplete, onRemove }: DocumentUploaderProps) {
  const [status, setStatus] = useState<'IDLE' | 'UPLOADING' | 'COMPLETE' | 'ERROR'>('IDLE')
  const [file, setFile] = useState<File | null>(null)
  const [progress, setProgress] = useState(0)
  const [errorMsg, setErrorMsg] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0]
    if (!selected) return

    setFile(selected)
    setStatus('UPLOADING')
    setProgress(0)
    setErrorMsg('')

    // Simulate file upload progress visually
    for (let i = 0; i <= 90; i += 30) {
      await new Promise(r => setTimeout(r, 100))
      setProgress(i)
    }

    try {
      const formData = new FormData()
      formData.append('file', selected)
      formData.append('type', documentType)

      const res = await fetch('http://localhost:4000/api/upload', {
        method: 'POST',
        body: formData
      }).then(r => r.json())

      if (res.success) {
        setProgress(100)
        setStatus('COMPLETE')
        onUploadComplete({ ...res, documentType, fileName: selected.name })
      } else {
        throw new Error(res.error || "Failed to upload document")
      }
    } catch (err: any) {
      setStatus('ERROR')
      setErrorMsg(err.message || 'Upload failed. Please try again.')
    }
  }

  const handleRemove = () => {
    setFile(null)
    setStatus('IDLE')
    setProgress(0)
    onRemove()
  }

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B'
    else if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB'
    else return (bytes / 1048576).toFixed(1) + ' MB'
  }

  return (
    <div className={`relative rounded-lg border-2 transition-all p-4 
      ${status === 'IDLE' ? 'border-dashed border-border hover:border-primary/50 bg-muted/10' : 
        status === 'COMPLETE' ? 'border-solid border-emerald-500/50 bg-emerald-500/5' : 
        status === 'ERROR' ? 'border-solid border-red-500/50 bg-red-500/5' : 
        'border-solid border-primary/50 bg-primary/5'}`}>
      
      {isMandatory && status === 'IDLE' && (
        <span className="absolute top-2 right-2 text-[10px] font-bold px-1.5 py-0.5 rounded-sm bg-red-100 text-red-600 uppercase">
          Required
        </span>
      )}

      {status === 'IDLE' && (
        <div 
          className="flex flex-col items-center justify-center py-4 cursor-pointer"
          onClick={() => inputRef.current?.click()}
        >
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center mb-3">
            <UploadCloud className="w-5 h-5 text-primary" />
          </div>
          <h4 className="font-semibold text-sm mb-1">{documentType}</h4>
          <p className="text-xs text-muted-foreground text-center">Click to upload PDF, PNG, or JPG</p>
        </div>
      )}

      {status !== 'IDLE' && file && (
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 flex-1 min-w-0">
            <div className={`w-10 h-10 rounded-lg shrink-0 flex items-center justify-center
              ${status === 'COMPLETE' ? 'bg-emerald-500/20 text-emerald-600' : 
                status === 'ERROR' ? 'bg-red-500/20 text-red-600' : 
                'bg-primary/20 text-primary'}`}>
              {status === 'COMPLETE' ? <CheckCircle2 className="w-5 h-5" /> : 
               status === 'ERROR' ? <AlertCircle className="w-5 h-5" /> : 
               <File className="w-5 h-5" />}
            </div>
            
            <div className="flex-1 min-w-0">
              <h4 className="font-semibold text-sm truncate">{file.name}</h4>
              <p className="text-xs text-muted-foreground">{formatSize(file.size)}</p>
              
              {(status === 'UPLOADING') && (
                <div className="mt-3 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="text-primary">Uploading...</span>
                    <span>{progress}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-muted overflow-hidden rounded-full">
                    <div 
                      className="h-full bg-primary transition-all duration-300" 
                      style={{ width: `${progress}%` }} 
                    />
                  </div>
                </div>
              )}
              
              {status === 'COMPLETE' && (
                <p className="text-xs text-emerald-600 font-medium mt-1 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> This document has been uploaded successfully. Compliance analysis has not been started.
                </p>
              )}
              
              {status === 'ERROR' && (
                <p className="text-xs text-red-600 font-medium mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> {errorMsg}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground" onClick={() => inputRef.current?.click()}>
              <RefreshCw className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={handleRemove}>
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}

      <input 
        type="file" 
        className="hidden" 
        ref={inputRef} 
        accept=".pdf,.png,.jpg,.jpeg" 
        onChange={handleFileChange} 
      />
    </div>
  )
}
