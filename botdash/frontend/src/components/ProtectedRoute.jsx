// src/components/ProtectedRoute.jsx - Guards dashboard routes
import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Spinner } from './UI';
import { Zap } from 'lucide-react';

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-surface-0 flex flex-col items-center justify-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-accent flex items-center justify-center glow-accent">
          <Zap className="w-6 h-6 text-white" />
        </div>
        <Spinner size={20} />
        <p className="text-sm text-white/30">Loading session…</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  return children;
}
