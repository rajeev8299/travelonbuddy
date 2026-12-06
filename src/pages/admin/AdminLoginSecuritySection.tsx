import React, { useState, useEffect, useCallback } from 'react';
import {
  Shield,
  Lock,
  Unlock,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  Save,
  Activity,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface SecurityConfig {
  enabled: boolean;
  maxFailedAttempts: number;
  lockoutDurationMinutes: number;
  windowMinutes: number;
  registrationLimitPerHour: number;
  forgotPasswordLimitPerHour: number;
  otpGenLimitPer10m: number;
  otpVerifyLimitPer10m: number;
  resendVerifyLimitPer15m: number;
  updatedBy: string | null;
  updatedAt: string;
}

interface ActiveLockout {
  bucket_key: string;
  scope: string;
  identifier_masked: string;
  ip_address: string;
  attempt_count: number;
  locked_until_ms: number;
  lock_reason: string | null;
  updated_at: string;
}

interface SecurityLog {
  id: string;
  created_at: string;
  event_type: string;
  endpoint: string;
  ip_address: string;
  account_masked: string;
  attempt_count: number;
  lockout_minutes: number;
  reason: string | null;
}

const DEFAULT_CONFIG: SecurityConfig = {
  enabled: true,
  maxFailedAttempts: 5,
  lockoutDurationMinutes: 15,
  windowMinutes: 15,
  registrationLimitPerHour: 5,
  forgotPasswordLimitPerHour: 3,
  otpGenLimitPer10m: 3,
  otpVerifyLimitPer10m: 5,
  resendVerifyLimitPer15m: 3,
  updatedBy: null,
  updatedAt: new Date().toISOString(),
};

const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000').replace(/\/+$/, '');

export const AdminLoginSecuritySection: React.FC = () => {
  const { currentUser, showToast } = useApp();
  const [config, setConfig] = useState<SecurityConfig>(DEFAULT_CONFIG);
  const [stats, setStats] = useState({ activeLockoutCount: 0, blockedAttempts24h: 0, failedLogins24h: 0 });
  const [activeLockouts, setActiveLockouts] = useState<ActiveLockout[]>([]);
  const [logs, setLogs] = useState<SecurityLog[]>([]);
  const [backendConnected, setBackendConnected] = useState<boolean>(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(false);

  const isAuthorizedAdmin =
    currentUser?.role === 'admin' &&
    (currentUser.email.toLowerCase() === 'admin@travelonbuddy.com' || currentUser.id === 'user-admin-1');

  const getAuthHeaders = (): HeadersInit => {
    const token = localStorage.getItem('tob_api_token') || '';
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  };

  const fetchSecurityData = useCallback(async () => {
    setLoading(true);
    try {
      const [cfgRes, statsRes] = await Promise.all([
        fetch(`${API_BASE}/api/admin/security/config`, { headers: getAuthHeaders() }),
        fetch(`${API_BASE}/api/admin/security/stats`, { headers: getAuthHeaders() }),
      ]);

      if (cfgRes.ok && statsRes.ok) {
        const cfgJson = await cfgRes.json();
        const statsJson = await statsRes.json();
        if (cfgJson.success && cfgJson.config) setConfig(cfgJson.config);
        if (statsJson.success) {
          setStats(statsJson.stats || { activeLockoutCount: 0, blockedAttempts24h: 0, failedLogins24h: 0 });
          setActiveLockouts(statsJson.activeLockouts || []);
          setLogs(statsJson.logs || []);
        }
        setBackendConnected(true);
      } else {
        setBackendConnected(false);
      }
    } catch {
      setBackendConnected(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSecurityData();
  }, [fetchSecurityData]);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthorizedAdmin) {
      showToast('Access denied: Only Super Admin can modify security settings.');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}/api/admin/security/config`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          enabled: config.enabled,
          maxFailedAttempts: Number(config.maxFailedAttempts),
          lockoutDurationMinutes: Number(config.lockoutDurationMinutes),
          windowMinutes: Number(config.windowMinutes),
          registrationLimitPerHour: Number(config.registrationLimitPerHour),
          forgotPasswordLimitPerHour: Number(config.forgotPasswordLimitPerHour),
          otpGenLimitPer10m: Number(config.otpGenLimitPer10m),
          otpVerifyLimitPer10m: Number(config.otpVerifyLimitPer10m),
          resendVerifyLimitPer15m: Number(config.resendVerifyLimitPer15m),
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setConfig(data.config);
        showToast('Login security & rate-limit policy saved.');
        fetchSecurityData();
      } else {
        showToast(data.error || 'Failed to save security policy.');
      }
    } catch {
      showToast('Backend security API unreachable; policy saved locally for preview.');
    } finally {
      setSaving(false);
    }
  };

  const handleUnlock = async (bucketKey: string, masked: string) => {
    if (!isAuthorizedAdmin) return;
    try {
      const res = await fetch(`${API_BASE}/api/admin/security/unlock`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ bucketKey }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast(`Unlocked ${masked} successfully.`);
        fetchSecurityData();
      } else {
        showToast(data.error || 'Unable to unlock account.');
      }
    } catch {
      showToast('Backend security API unreachable.');
    }
  };

  const handleClearCounters = async () => {
    if (!isAuthorizedAdmin) return;
    try {
      const res = await fetch(`${API_BASE}/api/admin/security/clear-counters`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast(`Cleared ${data.cleared} active rate-limit counter(s).`);
        fetchSecurityData();
      } else {
        showToast(data.error || 'Unable to clear counters.');
      }
    } catch {
      showToast('Backend security API unreachable.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-sand-border space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-sand-border">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-light-orange text-saffron flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif text-xl font-bold text-river">
                Login Security & Rate Limits
              </h2>
              <p className="text-xs text-charcoal-muted">
                Persistent brute-force protection, account lockout policies, and security audit telemetry.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`px-3 py-1 rounded-full text-[11px] font-bold flex items-center gap-1.5 ${
                backendConnected
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border border-amber-200'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${backendConnected ? 'bg-emerald-500' : 'bg-amber-500'}`} />
              {backendConnected ? 'Backend Enforced' : 'Preview / API Offline'}
            </span>
            <button
              type="button"
              onClick={fetchSecurityData}
              disabled={loading}
              className="p-2 rounded-xl border border-sand-border hover:bg-sand/40 transition"
              title="Refresh Security Telemetry"
            >
              <RefreshCw className={`w-4 h-4 text-charcoal-muted ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Security Statistics Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
          <div className="p-4 rounded-2xl bg-ivory border border-sand-border space-y-1">
            <span className="text-[10px] font-bold uppercase text-charcoal-muted">Policy Status</span>
            <p className="font-serif text-lg font-bold text-river flex items-center gap-1.5">
              {config.enabled ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Active
                </>
              ) : (
                <>
                  <AlertTriangle className="w-4 h-4 text-amber-600" /> Disabled
                </>
              )}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-ivory border border-sand-border space-y-1">
            <span className="text-[10px] font-bold uppercase text-charcoal-muted">Active Lockouts</span>
            <p className="font-serif text-2xl font-bold text-river">{stats.activeLockoutCount}</p>
          </div>

          <div className="p-4 rounded-2xl bg-ivory border border-sand-border space-y-1">
            <span className="text-[10px] font-bold uppercase text-charcoal-muted">Blocked (24h)</span>
            <p className="font-serif text-2xl font-bold text-deep-orange">{stats.blockedAttempts24h}</p>
          </div>

          <div className="p-4 rounded-2xl bg-ivory border border-sand-border space-y-1">
            <span className="text-[10px] font-bold uppercase text-charcoal-muted">Failed Logins (24h)</span>
            <p className="font-serif text-2xl font-bold text-river">{stats.failedLogins24h}</p>
          </div>
        </div>

        {/* Configuration Form */}
        <form onSubmit={handleSaveConfig} className="space-y-5 text-xs">
          <div className="flex items-center justify-between p-4 rounded-2xl bg-sand/40 border border-sand-border">
            <div>
              <span className="font-bold text-river block">Enable Login & Auth Rate Limiting</span>
              <span className="text-[11px] text-charcoal-muted">
                Enforce account + IP lockouts on login, registration, password reset, and OTP endpoints.
              </span>
            </div>
            <label className="inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={config.enabled}
                onChange={(e) => setConfig({ ...config, enabled: e.target.checked })}
                disabled={!isAuthorizedAdmin}
                className="w-4 h-4 accent-[#FF5F1F]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="font-bold text-river block">Max Failed Login Attempts</label>
              <input
                type="number"
                min={1}
                max={50}
                value={config.maxFailedAttempts}
                onChange={(e) => setConfig({ ...config, maxFailedAttempts: Number(e.target.value) })}
                disabled={!isAuthorizedAdmin}
                className="w-full p-2.5 rounded-xl border border-sand-border bg-white focus:outline-none focus:border-saffron"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-river block">Lockout Duration (Minutes)</label>
              <input
                type="number"
                min={1}
                max={1440}
                value={config.lockoutDurationMinutes}
                onChange={(e) => setConfig({ ...config, lockoutDurationMinutes: Number(e.target.value) })}
                disabled={!isAuthorizedAdmin}
                className="w-full p-2.5 rounded-xl border border-sand-border bg-white focus:outline-none focus:border-saffron"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-river block">Rate-Limit Window (Minutes)</label>
              <input
                type="number"
                min={1}
                max={1440}
                value={config.windowMinutes}
                onChange={(e) => setConfig({ ...config, windowMinutes: Number(e.target.value) })}
                disabled={!isAuthorizedAdmin}
                className="w-full p-2.5 rounded-xl border border-sand-border bg-white focus:outline-none focus:border-saffron"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-charcoal-muted block">Register / hr</label>
              <input
                type="number"
                min={1}
                max={200}
                value={config.registrationLimitPerHour}
                onChange={(e) => setConfig({ ...config, registrationLimitPerHour: Number(e.target.value) })}
                disabled={!isAuthorizedAdmin}
                className="w-full p-2 rounded-xl border border-sand-border bg-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-charcoal-muted block">Forgot PW / hr</label>
              <input
                type="number"
                min={1}
                max={200}
                value={config.forgotPasswordLimitPerHour}
                onChange={(e) => setConfig({ ...config, forgotPasswordLimitPerHour: Number(e.target.value) })}
                disabled={!isAuthorizedAdmin}
                className="w-full p-2 rounded-xl border border-sand-border bg-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-charcoal-muted block">OTP Gen / 10m</label>
              <input
                type="number"
                min={1}
                max={200}
                value={config.otpGenLimitPer10m}
                onChange={(e) => setConfig({ ...config, otpGenLimitPer10m: Number(e.target.value) })}
                disabled={!isAuthorizedAdmin}
                className="w-full p-2 rounded-xl border border-sand-border bg-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-charcoal-muted block">OTP Verify / 10m</label>
              <input
                type="number"
                min={1}
                max={200}
                value={config.otpVerifyLimitPer10m}
                onChange={(e) => setConfig({ ...config, otpVerifyLimitPer10m: Number(e.target.value) })}
                disabled={!isAuthorizedAdmin}
                className="w-full p-2 rounded-xl border border-sand-border bg-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-charcoal-muted block">Resend / 15m</label>
              <input
                type="number"
                min={1}
                max={200}
                value={config.resendVerifyLimitPer15m}
                onChange={(e) => setConfig({ ...config, resendVerifyLimitPer15m: Number(e.target.value) })}
                disabled={!isAuthorizedAdmin}
                className="w-full p-2 rounded-xl border border-sand-border bg-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={handleClearCounters}
              disabled={!isAuthorizedAdmin}
              className="px-4 py-2.5 rounded-xl border border-red-200 text-red-600 font-semibold hover:bg-red-50 flex items-center gap-1.5 transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Rate-Limit Counters</span>
            </button>

            <button
              type="submit"
              disabled={!isAuthorizedAdmin || saving}
              className="px-6 py-2.5 rounded-xl bg-saffron text-white font-bold hover:bg-deep-orange flex items-center gap-2 shadow-sm transition disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving Policy...' : 'Save Security Policy'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Active Lockouts */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-sand-border space-y-4">
        <div className="flex items-center gap-2">
          <Lock className="w-4 h-4 text-deep-orange" />
          <h3 className="font-serif text-lg font-bold text-river">Active Account & IP Lockouts</h3>
        </div>

        {activeLockouts.length === 0 ? (
          <div className="p-6 text-center text-xs text-charcoal-muted bg-ivory rounded-2xl border border-sand-border">
            No accounts or IP addresses are currently locked out.
          </div>
        ) : (
          <div className="table-responsive-container rounded-2xl border border-sand-border">
            <table className="w-full text-left text-xs min-w-[640px]">
              <thead className="bg-ivory border-b border-sand-border text-charcoal-muted uppercase text-[10px] font-bold">
                <tr>
                  <th className="p-3.5">Account / Scope</th>
                  <th className="p-3.5">IP Address</th>
                  <th className="p-3.5">Attempts</th>
                  <th className="p-3.5">Reason</th>
                  <th className="p-3.5">Unlocks At</th>
                  <th className="p-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand-border/60">
                {activeLockouts.map((lock) => (
                  <tr key={lock.bucket_key}>
                    <td className="p-3.5 font-semibold text-river">
                      {lock.identifier_masked}
                      <span className="block text-[10px] text-charcoal-muted uppercase">{lock.scope}</span>
                    </td>
                    <td className="p-3.5 font-mono text-charcoal-muted">{lock.ip_address || '***'}</td>
                    <td className="p-3.5 font-bold text-deep-orange">{lock.attempt_count}</td>
                    <td className="p-3.5 text-charcoal-light">{lock.lock_reason || 'Rate limit exceeded'}</td>
                    <td className="p-3.5 text-charcoal-muted">
                      {new Date(lock.locked_until_ms).toLocaleTimeString()}
                    </td>
                    <td className="p-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleUnlock(lock.bucket_key, lock.identifier_masked)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold hover:bg-emerald-100 inline-flex items-center gap-1"
                      >
                        <Unlock className="w-3 h-3" /> Unlock
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Security Event Logs */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-sand-border space-y-4">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-saffron" />
          <h3 className="font-serif text-lg font-bold text-river">Security & Rate-Limit Audit Logs</h3>
        </div>

        {logs.length === 0 ? (
          <div className="p-6 text-center text-xs text-charcoal-muted bg-ivory rounded-2xl border border-sand-border">
            No security events recorded yet.
          </div>
        ) : (
          <div className="table-responsive-container rounded-2xl border border-sand-border">
            <table className="w-full text-left text-xs min-w-[700px]">
              <thead className="bg-ivory border-b border-sand-border text-charcoal-muted uppercase text-[10px] font-bold">
                <tr>
                  <th className="p-3.5">Timestamp</th>
                  <th className="p-3.5">Event</th>
                  <th className="p-3.5">Account</th>
                  <th className="p-3.5">IP Address</th>
                  <th className="p-3.5">Endpoint</th>
                  <th className="p-3.5">Attempts / Lock</th>
                  <th className="p-3.5">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand-border/60">
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="p-3.5 text-charcoal-muted whitespace-nowrap">{log.created_at}</td>
                    <td className="p-3.5 font-bold text-river">{log.event_type}</td>
                    <td className="p-3.5 font-mono">{log.account_masked}</td>
                    <td className="p-3.5 font-mono text-charcoal-muted">{log.ip_address}</td>
                    <td className="p-3.5 font-mono text-[11px]">{log.endpoint}</td>
                    <td className="p-3.5">
                      {log.attempt_count} {log.lockout_minutes > 0 ? `(${log.lockout_minutes}m lock)` : ''}
                    </td>
                    <td className="p-3.5 text-charcoal-light">{log.reason || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
