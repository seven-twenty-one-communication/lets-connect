'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Lock,
  Phone,
  Server,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  ApiError,
  devPromoteToAdmin,
  fetchMe,
  fetchRuntimeConfig,
  getApiBaseUrl,
  sendAdminOtp,
  setApiBaseUrl,
  setStoredToken,
  verifyAdminOtp,
} from '@/lib/adminApi';
import { MeProfile, RuntimeConfig } from '@/lib/types';

interface AdminLoginProps {
  onAuthenticated: (profile: MeProfile, config: RuntimeConfig) => void;
}

export function AdminLogin({ onAuthenticated }: AdminLoginProps) {
  const [apiUrl, setApiUrl] = useState(getApiBaseUrl());
  const [showServerConfig, setShowServerConfig] = useState(false);
  const [runtimeConfig, setRuntimeConfig] = useState<RuntimeConfig>({
    sandboxMode: false,
    mockOtp: false,
    mockPayments: false,
    mockVoice: false,
    autoAcceptCalls: false,
  });

  const [phoneDigits, setPhoneDigits] = useState('9876543210');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [debugOtp, setDebugOtp] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsAdminPromotion, setNeedsAdminPromotion] = useState(false);
  const [signedInProfile, setSignedInProfile] = useState<MeProfile | null>(null);

  const loadConfig = async (urlToUse?: string) => {
    if (urlToUse) {
      setApiBaseUrl(urlToUse);
    }
    try {
      const cfg = await fetchRuntimeConfig();
      setRuntimeConfig(cfg);
      setError(null);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      }
    }
  };

  useEffect(() => {
    loadConfig();
  }, []);

  const formattedPhone = phoneDigits.startsWith('+')
    ? phoneDigits
    : `+91${phoneDigits.replace(/\D/g, '')}`;

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = phoneDigits.replace(/\D/g, '');
    if (cleaned.length !== 10) {
      setError('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    setApiBaseUrl(apiUrl);
    setLoading(true);
    setError(null);
    setDebugOtp(null);
    try {
      const res = await sendAdminOtp(`+91${cleaned}`);
      setOtpSent(true);
      if (res.debugOtp) {
        setDebugOtp(res.debugOtp);
      }
      if (res.sandboxMode) {
        setRuntimeConfig((prev) => ({ ...prev, sandboxMode: true, mockOtp: true }));
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to send OTP to backend.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.trim().length < 4) {
      setError('Enter the 6-digit OTP code.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const session = await verifyAdminOtp(formattedPhone, otp.trim());
      setStoredToken(session.accessToken);
      const me = await fetchMe();
      const cfg = await fetchRuntimeConfig().catch(() => runtimeConfig);
      setRuntimeConfig(cfg);

      if (me.role === 'ADMIN') {
        onAuthenticated(me, cfg);
      } else {
        setSignedInProfile(me);
        setNeedsAdminPromotion(true);
      }
    } catch (err) {
      setStoredToken(null);
      setError(err instanceof Error ? err.message : 'Invalid or expired OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handlePromoteDevAdmin = async () => {
    setLoading(true);
    setError(null);
    try {
      await devPromoteToAdmin();
      const me = await fetchMe();
      if (me.role === 'ADMIN') {
        onAuthenticated(me, runtimeConfig);
      } else {
        setError('Account promotion did not apply ADMIN role.');
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Dev admin promotion is disabled on production servers.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0D081A] relative overflow-hidden flex items-center justify-center p-4 sm:p-6">
      {/* Midnight Neon Ambient Glows */}
      <div className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-[#E11D74]/15 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-[#00D4FF]/15 blur-[120px]" />

      <div className="relative z-10 w-full max-w-md rounded-3xl border border-[#342454] bg-[#1A1030]/95 p-6 sm:p-8 shadow-2xl backdrop-blur-xl">
        {/* Brand Header */}
        <div className="flex items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-[#E11D74] to-[#7C3AED] flex items-center justify-center font-black text-white text-lg shadow-neon">
              LC
            </div>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-white">
                LetsConnect Admin
              </h1>
              <p className="text-xs text-slate-400">
                Host Pricing, Approvals & Moderation
              </p>
            </div>
          </div>

          {runtimeConfig.sandboxMode && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#00D4FF]/40 bg-[#00D4FF]/10 px-2.5 py-1 text-[11px] font-bold text-[#00D4FF]">
              <Sparkles className="w-3 h-3" />
              Sandbox
            </span>
          )}
        </div>

        {/* Backend Server URL Switcher */}
        <div className="mb-5">
          <button
            type="button"
            onClick={() => setShowServerConfig((v) => !v)}
            className="flex items-center gap-2 text-xs text-slate-400 hover:text-[#00D4FF] transition"
          >
            <Server className="w-3.5 h-3.5" />
            <span className="truncate">API: {apiUrl}</span>
            <span className="text-[#00D4FF] underline ml-1">
              {showServerConfig ? 'Hide' : 'Change'}
            </span>
          </button>

          {showServerConfig && (
            <div className="mt-2.5 flex gap-2">
              <input
                type="url"
                value={apiUrl}
                onChange={(e) => setApiUrl(e.target.value)}
                placeholder="http://localhost:8080/api/v1"
                className="flex-1 rounded-xl border border-[#342454] bg-[#0D081A] px-3 py-2 text-xs text-white focus:border-[#00D4FF] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => loadConfig(apiUrl)}
                className="rounded-xl bg-[#261844] border border-[#342454] px-3 py-2 text-xs font-semibold text-[#00D4FF] hover:bg-[#342454] transition"
              >
                Connect
              </button>
            </div>
          )}
        </div>

        {error && (
          <div className="mb-4 flex items-start gap-2.5 rounded-2xl border border-[#F43F5E]/40 bg-[#F43F5E]/10 p-3.5 text-xs text-rose-200">
            <AlertCircle className="w-4 h-4 text-[#F43F5E] shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {needsAdminPromotion && signedInProfile ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[#FFB800]/40 bg-[#FFB800]/10 p-4 space-y-2">
              <div className="flex items-center gap-2 text-sm font-bold text-[#FFB800]">
                <Lock className="w-4 h-4" />
                <span>Admin Role Required</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Signed in as{' '}
                <strong className="text-white">{signedInProfile.nickname}</strong>{' '}
                (role: <code className="text-[#00D4FF]">{signedInProfile.role}</code>).
                Only accounts with <code className="text-white">ADMIN</code> role can
                access moderation & host pricing endpoints.
              </p>
            </div>

            {runtimeConfig.sandboxMode ? (
              <button
                type="button"
                disabled={loading}
                onClick={handlePromoteDevAdmin}
                className="w-full flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#E11D74] to-[#9333EA] py-3.5 text-sm font-bold text-white shadow-neon hover:opacity-95 disabled:opacity-50 transition"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {loading
                    ? 'Promoting Account...'
                    : 'Enable Dev Admin Role (Sandbox)'}
                </span>
              </button>
            ) : (
              <p className="text-xs text-slate-400">
                Ask a database administrator to run:{' '}
                <code className="block mt-1.5 rounded-lg bg-[#0D081A] p-2 text-[11px] text-[#00D4FF]">
                  UPDATE users SET role = &apos;ADMIN&apos; WHERE phone_number = &apos;
                  {formattedPhone}&apos;;
                </code>
              </p>
            )}

            <button
              type="button"
              onClick={() => {
                setStoredToken(null);
                setNeedsAdminPromotion(false);
                setSignedInProfile(null);
                setOtpSent(false);
                setOtp('');
              }}
              className="w-full rounded-2xl border border-[#342454] bg-[#261844] py-2.5 text-xs font-semibold text-slate-300 hover:text-white transition"
            >
              Use a different phone number
            </button>
          </div>
        ) : !otpSent ? (
          <form onSubmit={handleSendOtp} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Admin Mobile Number
              </label>
              <div className="relative flex items-center">
                <span className="absolute left-3.5 text-sm font-semibold text-slate-400 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-[#00D4FF]" />
                  +91
                </span>
                <input
                  type="tel"
                  value={phoneDigits}
                  onChange={(e) =>
                    setPhoneDigits(e.target.value.replace(/\D/g, '').slice(0, 10))
                  }
                  placeholder="9876543210"
                  className="w-full rounded-2xl border border-[#342454] bg-[#0D081A] pl-16 pr-4 py-3 text-sm font-mono text-white placeholder-slate-500 focus:border-[#00D4FF] focus:outline-none"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-2xl bg-gradient-to-r from-[#E11D74] to-[#A855F7] py-3.5 text-sm font-bold text-white shadow-neon hover:opacity-95 disabled:opacity-50 transition"
            >
              {loading ? 'Sending OTP...' : 'Send Admin Login OTP'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            {debugOtp && (
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#10B981]/40 bg-[#10B981]/10 px-3.5 py-2.5 text-xs">
                <div className="flex items-center gap-2 text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    Sandbox OTP: <strong className="font-mono text-white">{debugOtp}</strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setOtp(debugOtp)}
                  className="rounded-lg bg-[#10B981]/20 px-2.5 py-1 text-[11px] font-bold text-emerald-200 hover:bg-[#10B981]/30 transition"
                >
                  Auto-fill
                </button>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Enter 6-Digit OTP sent to {formattedPhone}
              </label>
              <div className="relative flex items-center">
                <KeyRound className="absolute left-3.5 w-4 h-4 text-[#00D4FF]" />
                <input
                  type="text"
                  inputMode="numeric"
                  value={otp}
                  onChange={(e) =>
                    setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))
                  }
                  placeholder="123456"
                  className="w-full rounded-2xl border border-[#342454] bg-[#0D081A] pl-10 pr-4 py-3 text-base font-mono tracking-[0.28em] text-white placeholder-slate-500 focus:border-[#00D4FF] focus:outline-none"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-2xl bg-gradient-to-r from-[#E11D74] to-[#A855F7] py-3.5 text-sm font-bold text-white shadow-neon hover:opacity-95 disabled:opacity-50 transition"
            >
              {loading ? 'Verifying...' : 'Verify & Open Admin Portal'}
            </button>

            <button
              type="button"
              onClick={() => {
                setOtpSent(false);
                setOtp('');
                setDebugOtp(null);
                setError(null);
              }}
              className="w-full rounded-2xl border border-[#342454] bg-[#261844] py-2.5 text-xs font-semibold text-slate-300 hover:text-white transition"
            >
              Change Phone Number
            </button>
          </form>
        )}

        <div className="mt-6 pt-4 border-t border-[#342454]/70 flex items-center justify-between text-[11px] text-slate-400">
          <span>Zero-Trust JWT Auth</span>
          <a
            href="/expert"
            className="text-[#00D4FF] hover:underline font-medium"
          >
            Public Creator Form →
          </a>
        </div>
      </div>
    </div>
  );
}
