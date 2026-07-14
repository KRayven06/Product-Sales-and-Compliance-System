import React from 'react';
import { SemanticIndicator } from '@/components/ui/semantic-indicator';

export const StatusBadge = ({ status }: { status?: string }) => {
  let labelText = status ? status.replace(/_/g, ' ') : 'Unknown';
  if (labelText === 'SUCCESS WITH WARNING') labelText = 'Warning';

  return (
    <div className="inline-flex items-center whitespace-nowrap shrink-0 px-2.5 py-0.5 rounded-full text-xs font-medium border border-border bg-surface text-foreground shadow-sm">
      <SemanticIndicator status={status} className="w-2 h-2 mr-2 shrink-0" />
      <span className="capitalize truncate">{labelText.toLowerCase()}</span>
    </div>
  );
};
