import React from 'react';
import { SemanticIndicator } from '@/components/ui/semantic-indicator';

export const StatusBadge = ({ status }: { status?: string }) => {
  const labelText = status ? status.replace(/_/g, ' ') : 'Unknown';

  return (
    <div className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border border-border bg-surface text-foreground shadow-sm">
      <SemanticIndicator status={status} className="w-2 h-2 mr-2" />
      <span className="capitalize">{labelText.toLowerCase()}</span>
    </div>
  );
};
