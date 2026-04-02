// src/components/UI.jsx - Shared reusable UI components

import { clsx } from 'clsx';
import { AlertTriangle, CheckCircle2, XCircle, Info } from 'lucide-react';

// ─── Skeleton Loader ──────────────────────────────────────────────────────────
export function Skeleton({ className }) {
  return <div className={clsx('skeleton h-4 w-full', className)} />;
}

export function CardSkeleton() {
  return (
    <div className="card animate-pulse space-y-3">
      <Skeleton className="h-3 w-24" />
      <Skeleton className="h-8 w-16" />
      <Skeleton className="h-3 w-32" />
    </div>
  );
}

// ─── Status Badge ─────────────────────────────────────────────────────────────
export function StatusBadge({ status }) {
  const map = {
    success: { label: 'Success', classes: 'bg-success/10 text-success border-success/20' },
    failure: { label: 'Failed',  classes: 'bg-danger/10 text-danger border-danger/20' },
    running: { label: 'Running', classes: 'bg-accent/10 text-accent border-accent/20' },
  };
  const s = map[status] || { label: status, classes: 'bg-white/5 text-white/50 border-white/10' };

  return (
    <span className={clsx('badge border', s.classes)}>
      {status === 'running' && (
        <span className="inline-block w-1.5 h-1.5 rounded-full bg-accent status-dot" />
      )}
      {status === 'success' && <span className="inline-block w-1.5 h-1.5 rounded-full bg-success" />}
      {status === 'failure' && <span className="inline-block w-1.5 h-1.5 rounded-full bg-danger" />}
      {s.label}
    </span>
  );
}

// ─── Bot Online/Offline indicator ─────────────────────────────────────────────
export function OnlineIndicator({ isOnline, isRunning }) {
  if (isRunning) {
    return (
      <div className="flex items-center gap-2">
        <span className="relative flex h-2.5 w-2.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent opacity-75" />
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-accent" />
        </span>
        <span className="text-accent text-sm font-medium">Running</span>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-2">
      <span className={clsx(
        'inline-flex rounded-full h-2.5 w-2.5',
        isOnline ? 'bg-success status-dot' : 'bg-white/20'
      )} />
      <span className={clsx('text-sm font-medium', isOnline ? 'text-success' : 'text-white/40')}>
        {isOnline ? 'Enabled' : 'Disabled'}
      </span>
    </div>
  );
}

// ─── Confirmation Modal ───────────────────────────────────────────────────────
export function ConfirmModal({ open, title, description, confirmLabel = 'Confirm',
  confirmClass = 'btn-primary', onConfirm, onCancel, loading }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative card max-w-md w-full animate-slide-up border-border-bright shadow-2xl">
        <h3 className="text-base font-semibold text-white mb-2">{title}</h3>
        <p className="text-sm text-white/50 mb-6">{description}</p>
        <div className="flex gap-3 justify-end">
          <button className="btn-secondary" onClick={onCancel} disabled={loading}>Cancel</button>
          <button className={confirmClass} onClick={onConfirm} disabled={loading}>
            {loading ? 'Processing…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Empty State ──────────────────────────────────────────────────────────────
export function EmptyState({ icon: Icon, title, description }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-12 h-12 rounded-xl bg-surface-3 border border-border flex items-center justify-center mb-4">
        <Icon className="w-5 h-5 text-white/30" />
      </div>
      <p className="text-sm font-medium text-white/50">{title}</p>
      {description && <p className="text-xs text-white/30 mt-1 max-w-xs">{description}</p>}
    </div>
  );
}

// ─── Alert Banner ─────────────────────────────────────────────────────────────
export function AlertBanner({ type = 'info', message }) {
  const map = {
    info:    { icon: Info,          classes: 'bg-accent/10 border-accent/20 text-accent' },
    success: { icon: CheckCircle2,  classes: 'bg-success/10 border-success/20 text-success' },
    warning: { icon: AlertTriangle, classes: 'bg-warning/10 border-warning/20 text-warning' },
    error:   { icon: XCircle,       classes: 'bg-danger/10 border-danger/20 text-danger' },
  };
  const { icon: Icon, classes } = map[type] || map.info;
  return (
    <div className={clsx('flex items-start gap-3 p-3 rounded-lg border text-sm', classes)}>
      <Icon className="w-4 h-4 mt-0.5 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

// ─── Toggle Switch ────────────────────────────────────────────────────────────
export function Toggle({ checked, onChange, disabled }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      disabled={disabled}
      className={clsx(
        'relative inline-flex w-11 h-6 rounded-full transition-colors duration-200 focus:outline-none',
        'focus:ring-2 focus:ring-accent/40 disabled:opacity-50 disabled:cursor-not-allowed',
        checked ? 'bg-accent' : 'bg-surface-4'
      )}
    >
      <span className={clsx(
        'inline-block w-4 h-4 rounded-full bg-white shadow-sm transition-transform duration-200 mt-1',
        checked ? 'translate-x-6' : 'translate-x-1'
      )} />
    </button>
  );
}

// ─── Stat Card ────────────────────────────────────────────────────────────────
export function StatCard({ label, value, sub, accent }) {
  return (
    <div className="stat-card">
      <span className="text-xs text-white/40 font-medium uppercase tracking-wider">{label}</span>
      <span className={clsx('text-2xl font-semibold', accent || 'text-white')}>{value}</span>
      {sub && <span className="text-xs text-white/30">{sub}</span>}
    </div>
  );
}

// ─── Page Header ─────────────────────────────────────────────────────────────
export function PageHeader({ title, description, action }) {
  return (
    <div className="flex items-start justify-between mb-6">
      <div>
        <h1 className="text-xl font-semibold text-white">{title}</h1>
        {description && <p className="text-sm text-white/40 mt-0.5">{description}</p>}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}

// ─── Loading Spinner ──────────────────────────────────────────────────────────
export function Spinner({ size = 16 }) {
  return (
    <svg
      className="animate-spin text-accent"
      style={{ width: size, height: size }}
      xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"
    >
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );
}
