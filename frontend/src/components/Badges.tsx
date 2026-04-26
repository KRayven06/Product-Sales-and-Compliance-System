import { XOctagon, AlertTriangle, Zap, ShieldCheck, HelpCircle, ShieldAlert, Clock } from "lucide-react";

export const StatusBadge = ({ status }: { status: string }) => {
  const map: Record<string, { color: string, bg: string, icon: React.ReactNode }> = {
    'COMPLIANT': { color: 'text-emerald-500 border-emerald-500/20', bg: 'bg-emerald-500/10', icon: <ShieldCheck className="w-3 h-3" /> },
    'NON_COMPLIANT': { color: 'text-red-500 border-red-500/20', bg: 'bg-red-500/10', icon: <ShieldAlert className="w-3 h-3" /> },
    'PENDING': { color: 'text-slate-500 border-slate-500/20', bg: 'bg-slate-500/10', icon: <Clock className="w-3 h-3" /> }
  }
  const s = status || 'PENDING';
  const displayInfo = map[s] || map['PENDING'];

  return (
    <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border uppercase tracking-wider ${displayInfo.bg} ${displayInfo.color}`}>
      {displayInfo.icon}
      {s.replace('_', ' ')}
    </div>
  );
};

export const SaleStatusBadge = ({ status }: { status: string }) => {
  const map: Record<string, string> = {
    'SUCCESS': 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
    'SUCCESS_WITH_WARNING': 'bg-amber-500/10 text-amber-500 border-amber-500/20',
    'FAILED': 'bg-red-500/10 text-red-500 border-red-500/20',
    'UNDER_REVIEW': 'bg-slate-500/10 text-slate-500 border-slate-500/20'
  }
  const s = status || 'UNDER_REVIEW';
  return (
    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border uppercase tracking-wider ${map[s] || map['UNDER_REVIEW']}`}>
      {s.replace(/_/g, ' ')}
    </span>
  );
};

export const SeverityBadge = ({ severity }: { severity: string }) => {
  const map: Record<string, { color: string, icon: React.ReactNode, bg: string }> = {
    'CRITICAL': { color: 'text-red-700 dark:text-red-500', icon: <XOctagon className="w-3.5 h-3.5" />, bg: 'bg-red-500/10' },
    'HIGH': { color: 'text-orange-500', icon: <AlertTriangle className="w-3.5 h-3.5" />, bg: 'bg-orange-500/10' },
    'MEDIUM': { color: 'text-amber-500', icon: <Zap className="w-3.5 h-3.5" />, bg: 'bg-amber-500/10' },
    'NONE': { color: 'text-emerald-500', icon: <ShieldCheck className="w-3.5 h-3.5" />, bg: 'bg-emerald-500/10' }
  }
  const s = map[severity] || { color: 'text-slate-500', icon: <HelpCircle className="w-3.5 h-3.5" />, bg: 'bg-slate-500/10' }
  return (
    <div className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md ${s.bg} ${s.color} text-[10px] font-bold uppercase tracking-wider`}>
      {s.icon} {severity || 'NONE'}
    </div>
  );
};
