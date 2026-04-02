// src/components/Sidebar.jsx - Dashboard sidebar with navigation
import { NavLink, useNavigate } from 'react-router-dom';
import { clsx } from 'clsx';
import {
  LayoutDashboard, Bot, ScrollText, Settings,
  LogOut, Zap, ChevronRight
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import toast from 'react-hot-toast';

const NAV_ITEMS = [
  { to: '/dashboard',          icon: LayoutDashboard, label: 'Overview' },
  { to: '/dashboard/control',  icon: Bot,             label: 'Bot Control' },
  { to: '/dashboard/logs',     icon: ScrollText,      label: 'Logs' },
  { to: '/dashboard/settings', icon: Settings,        label: 'Settings' },
];

export default function Sidebar({ mobile, onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out successfully');
  };

  const avatarUrl = user?.avatarUrl;
  const displayName = user?.username || 'User';

  return (
    <div className={clsx(
      'flex flex-col h-full bg-surface-1 border-r border-border',
      mobile ? 'w-full' : 'w-60'
    )}>
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-5 py-5 border-b border-border">
        <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center glow-accent">
          <Zap className="w-4 h-4 text-white" />
        </div>
        <span className="font-semibold text-white text-base tracking-tight">BotDash</span>
        <span className="ml-auto text-xs px-1.5 py-0.5 rounded bg-accent/20 text-accent font-mono">v1.0</span>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        <p className="px-3 text-xs font-medium text-white/25 uppercase tracking-widest mb-3">Navigation</p>
        {NAV_ITEMS.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/dashboard'}
            onClick={onClose}
            className={({ isActive }) => clsx('nav-item', isActive && 'active')}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span>{label}</span>
            <ChevronRight className="w-3 h-3 ml-auto opacity-30" />
          </NavLink>
        ))}
      </nav>

      {/* User Profile */}
      <div className="p-3 border-t border-border">
        <div className="flex items-center gap-3 p-3 rounded-lg bg-surface-2 border border-border">
          {avatarUrl ? (
            <img src={avatarUrl} alt={displayName}
              className="w-8 h-8 rounded-full ring-2 ring-accent/20" />
          ) : (
            <div className="w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center text-accent text-sm font-medium">
              {displayName[0]?.toUpperCase()}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white truncate">{displayName}</p>
            <p className="text-xs text-white/30 font-mono truncate">#{user?.id?.slice(-6)}</p>
          </div>
          <button
            onClick={handleLogout}
            className="p-1.5 rounded-md hover:bg-danger/10 hover:text-danger text-white/30 transition-colors"
            title="Logout"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
