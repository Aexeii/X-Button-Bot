// src/pages/Logs.jsx - Bot run logs page with filtering and pagination
import { useState, useEffect, useCallback } from 'react';
import { format, formatDistanceToNow } from 'date-fns';
import { ScrollText, ChevronLeft, ChevronRight, RefreshCw, Filter } from 'lucide-react';
import api from '../lib/api';
import { PageHeader, StatusBadge, EmptyState, Spinner, Skeleton } from '../components/UI';
import { clsx } from 'clsx';

const STATUS_FILTERS = [
  { label: 'All',     value: '' },
  { label: 'Success', value: 'success' },
  { label: 'Failed',  value: 'failure' },
  { label: 'Running', value: 'running' },
];

function LogRow({ log }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <>
      <tr
        className={clsx(
          'border-b border-border hover:bg-surface-3/50 cursor-pointer transition-colors',
          expanded && 'bg-surface-3/30'
        )}
        onClick={() => setExpanded(e => !e)}
      >
        <td className="py-3 px-4">
          <StatusBadge status={log.status} />
        </td>
        <td className="py-3 px-4 font-mono text-xs text-white/50">
          {format(new Date(log.started_at), 'MMM d, HH:mm:ss')}
        </td>
        <td className="py-3 px-4">
          <span className="text-xs px-2 py-0.5 rounded-full bg-surface-4 text-white/50 capitalize">
            {log.trigger}
          </span>
        </td>
        <td className="py-3 px-4 text-xs text-white/40 font-mono">
          {log.duration_ms ? `${(log.duration_ms / 1000).toFixed(1)}s` : '—'}
        </td>
        <td className="py-3 px-4 text-xs text-white/30 truncate max-w-[200px]">
          {log.error_message ? (
            <span className="text-danger truncate">{log.error_message}</span>
          ) : (
            log.status === 'success' ? <span className="text-success">Completed successfully</span> : '—'
          )}
        </td>
        <td className="py-3 px-4 text-xs text-white/20 font-mono text-right">
          {formatDistanceToNow(new Date(log.started_at), { addSuffix: true })}
        </td>
      </tr>
      {expanded && log.error_message && (
        <tr className="bg-danger/5 border-b border-border">
          <td colSpan={6} className="py-3 px-4">
            <p className="text-xs text-white/40 mb-1">Error Details</p>
            <pre className="text-xs text-danger font-mono whitespace-pre-wrap break-all">
              {log.error_message}
            </pre>
          </td>
        </tr>
      )}
    </>
  );
}

export default function Logs() {
  const [logs, setLogs]         = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [loading, setLoading]   = useState(true);
  const [filter, setFilter]     = useState('');
  const [page, setPage]         = useState(1);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 20, ...(filter && { status: filter }) });
      const data = await api.get(`/api/bot/logs?${params}`);
      setLogs(data.logs);
      setPagination(data.pagination);
    } catch (err) {
      console.error('Failed to fetch logs:', err);
    } finally {
      setLoading(false);
    }
  }, [page, filter]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  // Reset to page 1 when filter changes
  const handleFilterChange = (val) => {
    setFilter(val);
    setPage(1);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Run Logs"
        description="Full history of all bot executions."
        action={
          <button onClick={fetchLogs} disabled={loading} className="btn-secondary text-xs">
            {loading ? <Spinner size={13} /> : <RefreshCw className="w-3.5 h-3.5" />}
            Refresh
          </button>
        }
      />

      {/* Filter Bar */}
      <div className="flex items-center gap-2 flex-wrap">
        <Filter className="w-3.5 h-3.5 text-white/30" />
        <span className="text-xs text-white/30">Filter:</span>
        {STATUS_FILTERS.map(({ label, value }) => (
          <button
            key={value}
            onClick={() => handleFilterChange(value)}
            className={clsx(
              'px-3 py-1 rounded-full text-xs font-medium transition-colors border',
              filter === value
                ? 'bg-accent/15 border-accent/30 text-accent'
                : 'bg-surface-2 border-border text-white/40 hover:text-white hover:border-border-bright'
            )}
          >
            {label}
          </button>
        ))}
        {pagination.total > 0 && (
          <span className="ml-auto text-xs text-white/25">
            {pagination.total} total {pagination.total === 1 ? 'run' : 'runs'}
          </span>
        )}
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-surface-3/50">
                <th className="text-left py-3 px-4 text-xs font-medium text-white/30 uppercase tracking-wider">Status</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-white/30 uppercase tracking-wider">Started</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-white/30 uppercase tracking-wider">Trigger</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-white/30 uppercase tracking-wider">Duration</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-white/30 uppercase tracking-wider">Result</th>
                <th className="text-right py-3 px-4 text-xs font-medium text-white/30 uppercase tracking-wider">Age</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i} className="border-b border-border">
                    {Array.from({ length: 6 }).map((__, j) => (
                      <td key={j} className="py-3 px-4">
                        <div className="skeleton h-4 rounded" style={{ width: ['60px','90px','50px','40px','120px','70px'][j] }} />
                      </td>
                    ))}
                  </tr>
                ))
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <EmptyState
                      icon={ScrollText}
                      title="No logs found"
                      description={filter ? 'Try changing the status filter.' : 'Trigger your first bot run to see logs here.'}
                    />
                  </td>
                </tr>
              ) : (
                logs.map(log => <LogRow key={log.id} log={log} />)
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-border">
            <span className="text-xs text-white/30">
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <div className="flex gap-2">
              <button
                className="btn-secondary py-1.5 px-3 text-xs"
                disabled={page <= 1 || loading}
                onClick={() => setPage(p => p - 1)}
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Prev
              </button>
              <button
                className="btn-secondary py-1.5 px-3 text-xs"
                disabled={page >= pagination.totalPages || loading}
                onClick={() => setPage(p => p + 1)}
              >
                Next <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Click hint */}
      {logs.length > 0 && (
        <p className="text-xs text-white/20 text-center">
          Click any row to expand error details.
        </p>
      )}
    </div>
  );
}
