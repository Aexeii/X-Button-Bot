// src/pages/Settings.jsx - Bot configuration settings page
import { useState, useEffect } from 'react';
import { Save, Globe, MousePointerClick, Cookie, Trash2, Info, Clock } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../lib/api';
import { PageHeader, AlertBanner, ConfirmModal, Spinner, Skeleton } from '../components/UI';

const CRON_PRESETS = [
  { label: 'Daily at 9am UTC',   value: '0 9 * * *' },
  { label: 'Daily at 12pm UTC',  value: '0 12 * * *' },
  { label: 'Daily at 6pm UTC',   value: '0 18 * * *' },
  { label: 'Every 12 hours',     value: '0 */12 * * *' },
  { label: 'Custom',             value: 'custom' },
];

export default function Settings() {
  const [config, setConfig]         = useState(null);
  const [loading, setLoading]       = useState(true);
  const [saving, setSaving]         = useState(false);
  const [savingCookies, setSavingCookies] = useState(false);
  const [confirmClear, setConfirmClear]   = useState(false);

  // Form state
  const [targetUrl, setTargetUrl]           = useState('');
  const [buttonSelector, setButtonSelector] = useState('');
  const [cronSchedule, setCronSchedule]     = useState('0 9 * * *');
  const [cronPreset, setCronPreset]         = useState('0 9 * * *');
  const [cookiesJson, setCookiesJson]       = useState('');
  const [cookieError, setCookieError]       = useState('');

  useEffect(() => {
    async function fetchConfig() {
      try {
        const data = await api.get('/api/settings');
        setConfig(data);
        setTargetUrl(data.target_url || '');
        setButtonSelector(data.button_selector || '');
        const sched = data.cron_schedule || '0 9 * * *';
        setCronSchedule(sched);
        const preset = CRON_PRESETS.find(p => p.value === sched && p.value !== 'custom');
        setCronPreset(preset ? sched : 'custom');
      } catch (err) {
        toast.error('Failed to load settings');
      } finally {
        setLoading(false);
      }
    }
    fetchConfig();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/api/settings', { targetUrl, buttonSelector, cronSchedule });
      toast.success('Settings saved successfully!');
    } catch (err) {
      toast.error(err?.error || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCookies = async () => {
    setCookieError('');
    let parsed;
    try {
      parsed = JSON.parse(cookiesJson || '[]');
      if (!Array.isArray(parsed)) throw new Error('Must be a JSON array');
    } catch (e) {
      setCookieError('Invalid JSON. Must be an array of cookie objects, e.g. [{"name":"x","value":"y","domain":"example.com"}]');
      return;
    }
    setSavingCookies(true);
    try {
      const res = await api.put('/api/settings/cookies', { cookies: parsed });
      toast.success(res.message);
      setConfig(c => ({ ...c, cookieCount: res.cookieCount }));
      setCookiesJson('');
    } catch (err) {
      toast.error(err?.error || 'Failed to save cookies');
    } finally {
      setSavingCookies(false);
    }
  };

  const handleClearCookies = async () => {
    setConfirmClear(false);
    try {
      await api.delete('/api/settings/cookies');
      toast.success('Cookies cleared');
      setConfig(c => ({ ...c, cookieCount: 0 }));
    } catch {
      toast.error('Failed to clear cookies');
    }
  };

  const handlePresetChange = (val) => {
    setCronPreset(val);
    if (val !== 'custom') setCronSchedule(val);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Settings"
        description="Configure target URL, element selector, schedule, and session cookies."
      />

      {/* Main Config Form */}
      <form onSubmit={handleSave} className="space-y-4">
        <div className="card space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-border">
            <Globe className="w-4 h-4 text-accent" />
            <h3 className="text-sm font-semibold text-white">Target Configuration</h3>
          </div>

          {/* Target URL */}
          <div>
            <label className="label">Target Website URL</label>
            {loading ? <Skeleton className="h-10 rounded-lg" /> : (
              <input
                type="url"
                className="input"
                placeholder="https://example.com/dashboard"
                value={targetUrl}
                onChange={e => setTargetUrl(e.target.value)}
                required
              />
            )}
            <p className="text-xs text-white/25 mt-1.5">
              The full URL the bot will navigate to before clicking the button.
            </p>
          </div>

          {/* Button Selector */}
          <div>
            <label className="label">Button Selector (CSS or XPath)</label>
            {loading ? <Skeleton className="h-10 rounded-lg" /> : (
              <input
                type="text"
                className="input"
                placeholder="#claim-button  or  .btn-primary  or  //button[text()='Claim']"
                value={buttonSelector}
                onChange={e => setButtonSelector(e.target.value)}
                required
              />
            )}
            <p className="text-xs text-white/25 mt-1.5">
              CSS selector or XPath expression identifying the button to click.
            </p>
          </div>

          {/* Schedule */}
          <div>
            <label className="label">
              <Clock className="inline w-3 h-3 mr-1" />
              Daily Run Schedule
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-2">
              {CRON_PRESETS.map(({ label, value }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => handlePresetChange(value)}
                  className={`text-xs px-3 py-2 rounded-lg border transition-colors text-left ${
                    cronPreset === value
                      ? 'border-accent/40 bg-accent/10 text-accent'
                      : 'border-border bg-surface-3 text-white/40 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            {cronPreset === 'custom' && (
              <input
                type="text"
                className="input mt-2"
                placeholder="0 9 * * *"
                value={cronSchedule}
                onChange={e => setCronSchedule(e.target.value)}
              />
            )}
            {cronPreset !== 'custom' && (
              <p className="text-xs text-white/25 mt-1.5 font-mono">
                Cron: <span className="text-white/40">{cronSchedule}</span> (UTC)
              </p>
            )}
          </div>

          <button
            type="submit"
            className="btn-primary w-full sm:w-auto justify-center"
            disabled={saving || loading}
          >
            {saving ? <><Spinner size={14} /> Saving…</> : <><Save className="w-4 h-4" /> Save Configuration</>}
          </button>
        </div>
      </form>

      {/* Cookies Section */}
      <div className="card space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-border">
          <div className="flex items-center gap-2">
            <Cookie className="w-4 h-4 text-warning" />
            <h3 className="text-sm font-semibold text-white">Session Cookies</h3>
          </div>
          {config?.cookieCount > 0 && (
            <span className="badge bg-warning/10 text-warning border border-warning/20">
              {config.cookieCount} stored
            </span>
          )}
        </div>

        <AlertBanner
          type="warning"
          message="Cookies are stored in the server database. Provide cookies exported from your browser to authenticate the bot as you. Never share your cookie JSON with anyone."
        />

        <div>
          <label className="label">Cookie JSON Array</label>
          <textarea
            className="input h-32 resize-none font-mono text-xs"
            placeholder={`[\n  {"name": "session_id", "value": "abc123", "domain": "example.com"},\n  {"name": "auth_token", "value": "xyz...", "domain": "example.com"}\n]`}
            value={cookiesJson}
            onChange={e => { setCookiesJson(e.target.value); setCookieError(''); }}
          />
          {cookieError && <p className="text-xs text-danger mt-1.5">{cookieError}</p>}
          <p className="text-xs text-white/25 mt-1.5">
            Export cookies as JSON using a browser extension like "EditThisCookie" or "Cookie-Editor".
          </p>
        </div>

        <div className="flex gap-3 flex-wrap">
          <button
            className="btn-primary"
            onClick={handleSaveCookies}
            disabled={savingCookies || !cookiesJson.trim()}
          >
            {savingCookies ? <><Spinner size={14} /> Saving…</> : <><Save className="w-4 h-4" /> Save Cookies</>}
          </button>
          {config?.cookieCount > 0 && (
            <button className="btn-danger" onClick={() => setConfirmClear(true)}>
              <Trash2 className="w-4 h-4" /> Clear Cookies
            </button>
          )}
        </div>
      </div>

      <ConfirmModal
        open={confirmClear}
        title="Clear all cookies?"
        description="All stored session cookies will be deleted. The bot may fail to authenticate on the target site until new cookies are provided."
        confirmLabel="Clear Cookies"
        confirmClass="btn-danger"
        onConfirm={handleClearCookies}
        onCancel={() => setConfirmClear(false)}
      />
    </div>
  );
}
