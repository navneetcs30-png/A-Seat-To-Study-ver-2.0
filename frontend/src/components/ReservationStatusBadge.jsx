import React from 'react';
import { Clock, CheckCircle2, XCircle, AlertCircle } from 'lucide-react';

export default function ReservationStatusBadge({ status, size = 'md' }) {
  const normStatus = (status || '').toUpperCase();

  const configs = {
    PENDING: {
      bg: 'bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-500/35',
      dot: 'bg-amber-500',
      icon: Clock,
      label: 'PENDING APPROVAL',
      desc: 'Waiting for Administrator Review'
    },
    APPROVED: {
      bg: 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-500/35',
      dot: 'bg-emerald-500',
      icon: CheckCircle2,
      label: 'RESERVED & APPROVED',
      desc: 'Seat Confirmed'
    },
    REJECTED: {
      bg: 'bg-rose-50 dark:bg-rose-500/15 text-rose-800 dark:text-rose-300 border-rose-300 dark:border-rose-500/35',
      dot: 'bg-rose-500',
      icon: XCircle,
      label: 'REQUEST DECLINED',
      desc: 'Declined by Administrator'
    },
    CANCELLED: {
      bg: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-300 dark:border-slate-700',
      dot: 'bg-slate-400',
      icon: AlertCircle,
      label: 'CANCELLED',
      desc: 'Cancelled by Student'
    }
  };

  const config = configs[normStatus] || configs.PENDING;
  const Icon = config.icon;

  const sizeClasses = {
    sm: 'text-[10px] px-2 py-0.5 gap-1',
    md: 'text-xs font-bold px-2.5 py-1 gap-1.5',
    lg: 'text-sm font-bold px-3 py-1.5 gap-2'
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border shadow-2xs tracking-wide uppercase transition-colors ${config.bg} ${sizeClasses[size] || sizeClasses.md}`}
      title={config.desc}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{config.label}</span>
    </span>
  );
}
