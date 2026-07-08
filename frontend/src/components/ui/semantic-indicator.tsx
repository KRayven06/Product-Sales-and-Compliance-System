import React from 'react'

export function getSemanticColor(status?: string): string {
  if (!status) return '#9CA3AF' // default gray

  const s = status.toLowerCase().replace(/[-_ ]/g, '')

  // Green
  if (['compliant', 'success', 'passed', 'healthy', 'approved', 'completed'].includes(s)) {
    return '#10B981' // Emerald 500
  }
  
  // Amber
  if (['pending', 'warning', 'successwithwarning', 'high', 'reviewrequired', 'medium'].includes(s)) {
    return '#F59E0B' // Amber 500
  }

  // Red
  if (['noncompliant', 'failed', 'critical', 'error', 'blocked', 'rejected', 'restricted'].includes(s)) {
    return '#EF4444' // Red 500
  }

  return '#9CA3AF'
}

export function SemanticIndicator({ status, className }: { status?: string, className?: string }) {
  return (
    <span 
      className={`inline-block rounded-full shrink-0 ${className || 'w-2 h-2'}`} 
      style={{ backgroundColor: getSemanticColor(status) }}
    />
  )
}
