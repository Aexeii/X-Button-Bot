// src/pages/Overview.jsx - Dashboard overview page
import { format, formatDistanceToNow } from 'date-fns';
import { Activity, CheckCircle2, XCircle, Clock, TrendingUp, Zap } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useBotStatus } from '../hooks/useBotStatus';
import { StatCard, CardSkeleton, OnlineIndicator, StatusBadge, PageHeader, AlertBanner } from '../components/UI';

function getNextRun(cronSchedule) {
  // Simple estimation for daily crons like "0 9 * * *"
  if (!cronSchedule) return null;
  const parts = cronSchedule.split(' ');
  if (parts.length !== 5) return null;
  const [min, hour] = parts;
  if (isNaN(parseInt(min)) || isNaN(parseInt(hour))) return 'Custom schedule';
  const now = new Date();
  const next = new Date();
  next.setUTCHours(parseInt(hour), parseInt(min), 0, 0);
  if (next <= now) next.setUTCDate(next.getUTCDate() + 1);
  return formatDistanceToNow(next, { addSuffix: true });
}

export default function Overview() {
  const { user } = useAuth();
  const { status, loading, error } = useBotStatus(5000);

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title={`${greeting()}, ${user?.username} 👋`}
        description="Here's what's happening with your bot today."
      />

      {error && <AlertBanner type="error" message={error} />}

      {/* Status Banner */}
      {loading ? (
        <div className="card border-border-bright skeleton h-16" />
      ) : (
        <div className="card border-border-bright flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-accent/10 border border-accent/20 flex items-center justify-center">
              <Zap className="w-5 h-5 text-accent" />
            </div>
            <div>
              <p className="text-xs text-white/40 uppercase tracking-wider mb-0.5">Bot Status</p>
              <OnlineIndicator isOnline={status?.isEnabled} isRunning={status?.isRunning} />
            </div>
          </div>
          {status?.lastRun && (
            <div className="text-right">
              <p className="text-xs text-white/40 uppercase tracking-wider mb-0.5">Last Run</p>
              <div className="flex items-center gap-2">
                <StatusBadge status={status.lastRun.status} />
                <span className="text-sm text-white/60">
                  {formatDistanceToNow(new Date(status.lastRun.started_at), { addSuffix: true })}
                </span>
              </div>
            </div>
          )}
          {status?.isEnabled && (
            <div className="text-right">
              <p className="text-xs text-white/40 uppercase tracking-wider mb-0.5">Next Run</p>
              <div className="flex items-center gap-1.5 text-sm text-white/60">
                <Clock className="w-3.5 h-3.5" />
                {getNextRun(status.config?.cronSchedule) || 'Unknown'}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Stats Grid */}
      <div>
        <h2 className="text-xs font-medium text-white/30 uppercase tracking-widest mb-3">Statistics</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => <CardSkeleton key={i} />)
          ) : (
            <>
              <StatCard
                label="Total Runs"
                value={status?.stats?.totalRuns ?? 0}
                sub="All time"
              />
              <StatCard
                label="Successful"
                value={status?.stats?.successfulRuns ?? 0}
                sub="All time"
                accent="text-success"
              />
              <StatCard
                label="Failed"
                value={status?.stats?.failedRuns ?? 0}
                sub="All time"
                accent={status?.stats?.failedRuns > 0 ? 'text-danger' : 'text-white'}
              />
              <StatCard
                label="Success Rate"
                value={`${status?.stats?.successRate ?? 0}%`}
                sub={status?.stats?.totalRuns > 0 ? `of ${status.stats.totalRuns} runs` : 'No runs yet'}
                accent={
                  status?.stats?.successRate >= 90 ? 'text-success' :
                  status?.stats?.successRate >= 70 ? 'text-warning' : 'text-danger'
                }
              />
            </>
          )}
        </div>
      </div>

      {/* Last Run Details */}
      {!loading && status?.lastRun && (
        <div>
          <h2 className="text-xs font-medium text-white/30 uppercase tracking-widest mb-3">Last Run Details</h2>
          <div className="card space-y-3">
            <div className="flex items-center justify-between py-2 border-b border-border">
              <span className="text-sm text-white/50">Status</span>
              <StatusBadge status={status.lastRun.status} />
            </div>
            <div className="flex items-center justify-between py-2 border-b border-border">
              <span className="text-sm text-white/50">Triggered by</span>
              <span className="text-sm text-white capitalize">{status.lastRun.trigger}</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-border">
              <span className="text-sm text-white/50">Started at</span>
              <span className="text-sm text-white font-mono">
                {format(new Date(status.lastRun.started_at), 'MMM d, HH:mm:ss')}
              </span>
            </div>
            {status.lastRun.duration_ms && (
              <div className="flex items-center justify-between py-2 border-b border-border">
                <span className="text-sm text-white/50">Duration</span>
                <span className="text-sm text-white font-mono">
                  {(status.lastRun.duration_ms / 1000).toFixed(1)}s
                </span>
              </div>
            )}
            {status.lastRun.error_message && (
              <div className="py-2">
                <span className="text-sm text-white/50 block mb-1.5">Error</span>
                <p className="text-sm text-danger font-mono bg-danger/5 border border-danger/10 rounded-lg p-3">
                  {status.lastRun.error_message}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {!loading && !status?.lastRun && (
        <div className="card border-dashed flex flex-col items-center justify-center py-12 text-center">
          <Activity className="w-10 h-10 text-white/15 mb-3" />
          <p className="text-sm font-medium text-white/40">No runs yet</p>
          <p className="text-xs text-white/25 mt-1">Go to Bot Control to trigger your first run.</p>
        </div>
      )}
    </div>
  );
}
