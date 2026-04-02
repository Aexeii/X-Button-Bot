// src/hooks/useBotStatus.js - Polling hook for bot status
import { useState, useEffect, useCallback } from 'react';
import api from '../lib/api';

export function useBotStatus(pollInterval = 5000) {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetch = useCallback(async () => {
    try {
      const data = await api.get('/api/bot/status');
      setStatus(data);
      setError(null);
    } catch (err) {
      setError(err?.error || 'Failed to fetch bot status');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch();
    const interval = setInterval(fetch, pollInterval);
    return () => clearInterval(interval);
  }, [fetch, pollInterval]);

  return { status, loading, error, refetch: fetch };
}
