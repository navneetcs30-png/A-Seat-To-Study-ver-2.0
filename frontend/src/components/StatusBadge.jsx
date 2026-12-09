import React from 'react';
import { CheckCircle2, XCircle, AlertTriangle, HelpCircle, Clock } from 'lucide-react';

export default function StatusBadge({ status, size = 'md', className = '' }) {
  const normStatus = (status || '').toUpperCase();

  const configs = {
    VACANT: {
      bg: 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30',
      dot: 'bg-emerald-500',
      icon: CheckCircle2,
      label: 'VACANT',
      description: 'Available for Study'
    },
    OCCUPIED: {
      bg: 'bg-rose-50 dark:bg-rose-500/15 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-500/30',
      dot: 'bg-rose-500',
      icon: XCircle,
      label: 'OCCUPIED',
      description: 'Class in Session'
    },
    UPCOMING: {
      bg: 'bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-500/30',
      dot: 'bg-amber-500',
      icon: AlertTriangle,
      label: 'ENDING SOON',
      description: 'Upcoming Lecture'
    },
    NOT_UPDATED: {
      bg: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700',
      dot: 'bg-slate-400',
      icon: HelpCircle,
      label: 'SCHEDULE NOT UPDATED',
      description: 'Pending Department Schedule'
    },
    CLOSED: {
      bg: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-300 dark:border-slate-700',
      dot: 'bg-slate-400',
      icon: Clock,
      label: 'CAMPUS CLOSED',
      description: 'Outside 9 AM - 5 PM'
    }
  };

  const config = configs[normStatus] || configs.NOT_UPDATED;
  const Icon = config.icon;

  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5 gap-1.5',
    md: 'text-xs font-semibold px-2.5 py-1 gap-2',
    lg: 'text-sm font-semibold px-3 py-1.5 gap-2.5'
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border shadow-xs tracking-wide uppercase transition-colors ${config.bg} ${sizeClasses[size] || sizeClasses.md} ${className}`}
      title={config.description}
    >
      <span className={`h-2 w-2 rounded-full shrink-0 ${config.dot}`} />
      <span>{config.label}</span>
    </span>
  );
}
