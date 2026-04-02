// src/pages/Login.jsx - Landing / Login page
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Zap, Bot, Clock, Shield } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

const FEATURES = [
  { icon: Bot,    label: 'Playwright Automation', desc: 'Headless browser clicks your button reliably' },
  { icon: Clock,  label: 'Daily Scheduling',      desc: 'Cron-based scheduling with timezone support' },
  { icon: Shield, label: 'Secure Sessions',       desc: 'Cookie-based auth stored safely server-side' },
];

export default function Login() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  // Already logged in — redirect to dashboard
  useEffect(() => {
    if (!loading && user) navigate('/dashboard');
  }, [user, loading, navigate]);

  const handleLogin = () => {
    window.location.href = '/auth/discord';
  };

  // Check for OAuth error params
  const params = new URLSearchParams(window.location.search);
  const oauthError = params.get('error');

  return (
    <div className="min-h-screen bg-surface-0 flex flex-col">
      {/* Background gradient */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-20%] left-[10%] w-[600px] h-[600px] bg-accent/5 rounded-full blur-3xl" />
        <div className="absolute bottom-[-10%] right-[5%] w-[400px] h-[400px] bg-purple-600/5 rounded-full blur-3xl" />
      </div>

      <div className="relative flex-1 flex flex-col items-center justify-center px-4 py-16">
        {/* Logo */}
        <div className="flex items-center gap-3 mb-12">
          <div className="w-12 h-12 rounded-2xl bg-accent flex items-center justify-center glow-accent">
            <Zap className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-white tracking-tight">BotDash</h1>
            <p className="text-xs text-white/30">Automation Dashboard</p>
          </div>
        </div>

        {/* Hero */}
        <div className="text-center max-w-lg mb-10">
          <h2 className="text-3xl md:text-4xl font-semibold text-white leading-tight mb-4">
            Your bot, on{' '}
            <span className="text-accent">autopilot</span>
          </h2>
          <p className="text-white/40 text-base leading-relaxed">
            Schedule, monitor, and control Playwright browser automations
            from a clean, real-time dashboard.
          </p>
        </div>

        {/* OAuth Error */}
        {oauthError && (
          <div className="mb-6 px-4 py-3 rounded-lg bg-danger/10 border border-danger/20 text-danger text-sm max-w-sm w-full text-center">
            {oauthError === 'oauth_denied' ? 'Discord login was cancelled.' : 'Discord login failed. Please try again.'}
          </div>
        )}

        {/* Login Card */}
        <div className="card max-w-sm w-full border-border-bright shadow-2xl mb-10">
          <h3 className="text-sm font-medium text-white/50 text-center mb-5">
            Sign in to continue
          </h3>
          <button
            onClick={handleLogin}
            className="w-full flex items-center justify-center gap-3 py-3 px-5 rounded-lg
              bg-[#5865F2] hover:bg-[#4752c4] active:bg-[#3c45a5] text-white font-medium
              transition-all duration-200 active:scale-95 focus:outline-none focus:ring-2 focus:ring-[#5865F2]/50"
          >
            {/* Discord logo SVG */}
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z"/>
            </svg>
            Continue with Discord
          </button>
          <p className="text-center text-xs text-white/20 mt-4">
            We only request your Discord identity, no DMs or servers access.
          </p>
        </div>

        {/* Feature list */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl w-full">
          {FEATURES.map(({ icon: Icon, label, desc }) => (
            <div key={label} className="card border-border text-center hover:border-border-bright transition-colors">
              <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center mx-auto mb-3">
                <Icon className="w-4 h-4 text-accent" />
              </div>
              <p className="text-sm font-medium text-white mb-1">{label}</p>
              <p className="text-xs text-white/30 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </div>

      <footer className="relative text-center py-6 text-xs text-white/20">
        BotDash &mdash; Built for automation enthusiasts
      </footer>
    </div>
  );
}
