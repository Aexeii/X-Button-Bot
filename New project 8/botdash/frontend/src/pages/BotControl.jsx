// src/pages/BotControl.jsx - Bot control panel page
import { useState } from 'react';
import { Play, Power, Globe, MousePointerClick, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../lib/api';
import { useBotStatus } from '../hooks/useBotStatus';
import {
  PageHeader, Toggle, ConfirmModal, OnlineIndicator,
  StatusBadge, AlertBanner, Spinner, CardSkeleton
} from '../components/UI';

export default function BotControl() {
  const { status, loading, refetch } = useBotStatus(3000);
  const [triggering, setTriggering] = useState(false);
  const [toggling, setToggling]   = useState(false);
  const [confirmTrigger, setConfirmTrigger] = useState(false);
  const [confirmToggle, setConfirmToggle]   = useState(false);

  const handleTrigger = async () => {
    setConfirmTrigger(false);
    setTriggering(true);
    try {
      await api.post('/api/bot/trigger');
      toast.success('Bot triggered! Check logs for live progress.');
      setTimeout(refetch, 1000);
    } catch (err) {
      toast.error(err?.error || 'Failed to trigger bot');
    } finally {
      setTriggering(false);
    }
  };

  const handleToggle = async () => {
    setConfirmToggle(false);
    setToggling(true);
    try {
      const res = await api.post('/api/bot/toggle');
      toast.success(res.message);
      refetch();
    } catch (err) {
      toast.error(err?.error || 'Failed to toggle bot');
    } finally {
      setToggling(false);
    }
  };

  const isRunning = status?.isRunning;
  const isEnabled = status?.isEnabled;
  const hasConfig = status?.config?.targetUrl && status?.config?.buttonSelector;

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Bot Control"
        description="Manually trigger the bot or toggle daily automation."
        action={
          <button onClick={refetch} className="btn-secondary text-xs">
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        }
      />

      {!loading && !hasConfig && (
        <AlertBanner
          type="warning"
          message="Bot is not configured yet. Go to Settings to set a target URL and button selector."
        />
      )}

      {/* Status Card */}
      {loading ? <CardSkeleton /> : (
        <div className="card border-border-bright">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <p className="text-xs text-white/40 uppercase tracking-wider mb-2">Current Status</p>
              <OnlineIndicator isOnline={isEnabled} isRunning={isRunning} />
            </div>
            {status?.lastRun && (
              <div className="flex items-center gap-3 text-sm text-white/40">
                <span>Last:</span>
                <StatusBadge status={status.lastRun.status} />
              </div>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Manual Trigger */}
        <div className="card space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-accent/10 border border-accent/20 flex items-center justify-center shrink-0">
              <Play className="w-4 h-4 text-accent" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">Manual Trigger</h3>
              <p className="text-xs text-white/40 mt-0.5 leading-relaxed">
                Run the bot immediately, regardless of the schedule. A new log entry will be created.
              </p>
            </div>
          </div>
          <button
            className="btn-primary w-full justify-center"
            disabled={isRunning || triggering || !hasConfig || loading}
            onClick={() => setConfirmTrigger(true)}
          >
            {isRunning || triggering ? (
              <><Spinner size={14} /> Running…</>
            ) : (
              <><Play className="w-4 h-4" /> Run Bot Now</>
            )}
          </button>
          {isRunning && (
            <p className="text-xs text-center text-accent animate-pulse">
              Bot is currently executing — check the Logs page for live updates.
            </p>
          )}
        </div>

        {/* Daily Automation Toggle */}
        <div className="card space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-success/10 border border-success/20 flex items-center justify-center shrink-0">
              <Power className="w-4 h-4 text-success" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">Daily Automation</h3>
              <p className="text-xs text-white/40 mt-0.5 leading-relaxed">
                Automatically run the bot on a daily cron schedule configured in Settings.
              </p>
            </div>
          </div>
          <div className="flex items-center justify-between p-3 rounded-lg bg-surface-3 border border-border">
            <div>
              <p className="text-sm font-medium text-white">
                {isEnabled ? 'Automation enabled' : 'Automation disabled'}
              </p>
              {status?.config?.cronSchedule && (
                <p className="text-xs text-white/30 font-mono mt-0.5">
                  Schedule: {status.config.cronSchedule}
                </p>
              )}
            </div>
            <Toggle
              checked={isEnabled || false}
              onChange={() => setConfirmToggle(true)}
              disabled={toggling || loading || !hasConfig}
            />
          </div>
        </div>
      </div>

      {/* Current Config Preview */}
      {!loading && hasConfig && (
        <div>
          <h2 className="text-xs font-medium text-white/30 uppercase tracking-widest mb-3">Active Configuration</h2>
          <div className="card space-y-3">
            <div className="flex items-start gap-3 py-2 border-b border-border">
              <Globe className="w-4 h-4 text-white/30 mt-0.5 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs text-white/40 mb-0.5">Target URL</p>
                <a
                  href={status.config.targetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-accent font-mono hover:underline truncate block"
                >
                  {status.config.targetUrl}
                </a>
              </div>
            </div>
            <div className="flex items-start gap-3 py-2">
              <MousePointerClick className="w-4 h-4 text-white/30 mt-0.5 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs text-white/40 mb-0.5">Button Selector</p>
                <code className="text-sm text-white/80 font-mono">{status.config.buttonSelector}</code>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Dialogs */}
      <ConfirmModal
        open={confirmTrigger}
        title="Trigger bot manually?"
        description="This will launch a headless browser session immediately and click your configured button. This action will be logged."
        confirmLabel="Yes, run now"
        confirmClass="btn-primary"
        onConfirm={handleTrigger}
        onCancel={() => setConfirmTrigger(false)}
        loading={triggering}
      />
      <ConfirmModal
        open={confirmToggle}
        title={isEnabled ? 'Disable automation?' : 'Enable automation?'}
        description={
          isEnabled
            ? 'The bot will no longer run on its daily schedule. You can re-enable it at any time.'
            : 'The bot will run automatically according to the configured cron schedule.'
        }
        confirmLabel={isEnabled ? 'Disable' : 'Enable'}
        confirmClass={isEnabled ? 'btn-danger' : 'btn-primary'}
        onConfirm={handleToggle}
        onCancel={() => setConfirmToggle(false)}
        loading={toggling}
      />
    </div>
  );
}
