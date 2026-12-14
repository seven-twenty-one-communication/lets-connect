'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Coins,
  ExternalLink,
  Headphones,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { AdminLogin } from '@/components/AdminLogin';
import { CatalogSection } from '@/components/CatalogSection';
import { HostsSection } from '@/components/HostsSection';
import { LeadsSection } from '@/components/LeadsSection';
import { LedgerSection } from '@/components/LedgerSection';
import { OverviewSection } from '@/components/OverviewSection';
import { PayoutsSection } from '@/components/PayoutsSection';
import { ReportsSection } from '@/components/ReportsSection';
import { UsersSection } from '@/components/UsersSection';
import {
  ApiError,
  fetchAdminCalls,
  fetchAdminCategories,
  fetchAdminGifts,
  fetchAdminHosts,
  fetchAdminLeads,
  fetchAdminOverview,
  fetchAdminPackages,
  fetchAdminPayouts,
  fetchAdminReports,
  fetchAdminTransactions,
  fetchAdminUsers,
  fetchMe,
  fetchRuntimeConfig,
  getStoredToken,
  logoutAdmin,
  setStoredToken,
} from '@/lib/adminApi';
import {
  AdminCallRecord,
  AdminCategory,
  AdminCoinPackage,
  AdminExpertLead,
  AdminGift,
  AdminHost,
  AdminOverview,
  AdminPayoutRequest,
  AdminReport,
  AdminTransaction,
  AdminUser,
  MeProfile,
  ReportStatus,
  RuntimeConfig,
} from '@/lib/types';

type NavTab =
  | 'overview'
  | 'hosts'
  | 'payouts'
  | 'users'
  | 'reports'
  | 'ledger'
  | 'catalog'
  | 'leads';

export default function AdminPortalPage() {
  const [booting, setBooting] = useState(true);
  const [adminProfile, setAdminProfile] = useState<MeProfile | null>(null);
  const [runtimeConfig, setRuntimeConfig] = useState<RuntimeConfig>({
    sandboxMode: false,
    mockOtp: false,
    mockPayments: false,
    mockVoice: false,
    autoAcceptCalls: false,
  });

  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [hosts, setHosts] = useState<AdminHost[]>([]);
  const [payouts, setPayouts] = useState<AdminPayoutRequest[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [calls, setCalls] = useState<AdminCallRecord[]>([]);
  const [transactions, setTransactions] = useState<AdminTransaction[]>([]);
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [reportStatus, setReportStatus] = useState<ReportStatus>('OPEN');
  const [leads, setLeads] = useState<AdminExpertLead[]>([]);
  const [packages, setPackages] = useState<AdminCoinPackage[]>([]);
  const [gifts, setGifts] = useState<AdminGift[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
    }, 4500);
  }, []);

  const loadAllAdminData = useCallback(
    async (currentReportStatus: ReportStatus = reportStatus) => {
      setRefreshing(true);
      setErrorBanner(null);
      try {
        const [
          overviewRes,
          hostsRes,
          payoutsRes,
          usersRes,
          callsRes,
          txRes,
          reportsRes,
          leadsRes,
          packsRes,
          giftsRes,
          catsRes,
        ] = await Promise.all([
          fetchAdminOverview(),
          fetchAdminHosts(),
          fetchAdminPayouts(),
          fetchAdminUsers(),
          fetchAdminCalls(),
          fetchAdminTransactions(),
          fetchAdminReports(currentReportStatus),
          fetchAdminLeads(),
          fetchAdminPackages(),
          fetchAdminGifts(),
          fetchAdminCategories(),
        ]);
        setOverview(overviewRes);
        setHosts(hostsRes);
        setPayouts(payoutsRes);
        setUsers(usersRes);
        setCalls(callsRes);
        setTransactions(txRes);
        setReports(reportsRes);
        setLeads(leadsRes);
        setPackages(packsRes);
        setGifts(giftsRes);
        setCategories(catsRes);
      } catch (err) {
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          setStoredToken(null);
          setAdminProfile(null);
          return;
        }
        setErrorBanner(
          err instanceof Error
            ? err.message
            : 'Unable to load Admin data from backend.',
        );
      } finally {
        setRefreshing(false);
      }
    },
    [reportStatus],
  );

  // Restore saved Admin session on mount
  useEffect(() => {
    let mounted = true;
    const init = async () => {
      const token = getStoredToken();
      const cfg = await fetchRuntimeConfig().catch(() => null);
      if (mounted && cfg) {
        setRuntimeConfig(cfg);
      }
      if (!token) {
        if (mounted) setBooting(false);
        return;
      }
      try {
        const me = await fetchMe();
        if (mounted && me.role === 'ADMIN') {
          setAdminProfile(me);
          await loadAllAdminData('OPEN');
        } else if (mounted) {
          setStoredToken(null);
        }
      } catch {
        setStoredToken(null);
      } finally {
        if (mounted) setBooting(false);
      }
    };
    init();
    return () => {
      mounted = false;
    };
  }, [loadAllAdminData]);

  const handleSignOut = async () => {
    await logoutAdmin();
    setAdminProfile(null);
    setOverview(null);
    setHosts([]);
    setPayouts([]);
    setUsers([]);
    setCalls([]);
    setTransactions([]);
    setReports([]);
    setLeads([]);
    setPackages([]);
    setGifts([]);
    setCategories([]);
  };

  if (booting) {
    return (
      <div className="min-h-screen bg-[#0D081A] flex items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-slate-300">
          <RefreshCw className="w-5 h-5 animate-spin text-[#00D4FF]" />
          <span>Connecting to LetsConnect Backend...</span>
        </div>
      </div>
    );
  }

  if (!adminProfile) {
    return (
      <AdminLogin
        onAuthenticated={async (profile, cfg) => {
          setAdminProfile(profile);
          setRuntimeConfig(cfg);
          await loadAllAdminData('OPEN');
        }}
      />
    );
  }

  const navItems: Array<{
    key: NavTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
    badgeTone?: string;
  }> = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    {
      key: 'hosts',
      label: 'Host Approvals & Rates',
      icon: Headphones,
      badge: overview?.pendingHostApplications || 0,
      badgeTone: 'bg-[#FFB800]/20 text-[#FFB800]',
    },
    {
      key: 'payouts',
      label: 'Host Payouts (₹)',
      icon: IndianRupee,
      badge: overview?.pendingPayoutsCount || 0,
      badgeTone: 'bg-[#10B981]/20 text-[#10B981]',
    },
    { key: 'users', label: 'Users & Wallets', icon: Users },
    {
      key: 'reports',
      label: 'Safety Reports',
      icon: ShieldAlert,
      badge: overview?.openReports || 0,
      badgeTone: 'bg-[#F43F5E]/20 text-[#F43F5E]',
    },
    { key: 'ledger', label: 'Calls & Coin Ledger', icon: Coins },
    { key: 'catalog', label: 'Packs, Gifts & Topics', icon: Package },
    {
      key: 'leads',
      label: 'Web Host Leads',
      icon: UserPlus,
      badge: overview?.pendingLeads || 0,
      badgeTone: 'bg-[#00D4FF]/20 text-[#00D4FF]',
    },
  ];

  const pageTitles: Record<NavTab, { title: string; subtitle: string }> = {
    overview: {
      title: 'Operations Overview',
      subtitle: 'Live platform health, voice billing, payouts & moderation queues',
    },
    hosts: {
      title: 'Host Approvals & Rate Control',
      subtitle:
        'Review mobile host registrations, set per-minute coin rate & host payout share',
    },
    payouts: {
      title: 'Host Payout Requests (UPI)',
      subtitle:
        'Approve, mark paid with UTR, or reject & refund host withdrawal requests',
    },
    users: {
      title: 'Users & Wallets',
      subtitle:
        'Manage accounts, adjust calling coin balances & enforce suspensions',
    },
    reports: {
      title: 'Trust & Safety Moderation',
      subtitle: 'Review in-call user reports and enforce zero-tolerance bans',
    },
    ledger: {
      title: 'Voice Calls & Coin Ledger',
      subtitle:
        'Per-minute billing logs, force-end active calls & full coin audit trail',
    },
    catalog: {
      title: 'App Economy & Discovery Catalog',
      subtitle:
        'Manage Coin Recharge Packs, In-Call Virtual Gifts & Discover Topic Categories',
    },
    leads: {
      title: 'Creator Web Leads',
      subtitle: 'Track incoming web host applications from the /expert portal',
    },
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#1A1030] border-r border-[#342454]">
      <div className="p-5 border-b border-[#342454] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#E11D74] to-[#7C3AED] flex items-center justify-center font-black text-white shadow-neon">
            LC
          </div>
          <div>
            <div className="text-sm font-extrabold text-white tracking-tight">
              LetsConnect
            </div>
            <div className="text-[11px] text-[#00D4FF] font-semibold">
              Admin Portal
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                setActiveTab(item.key);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold transition ${
                active
                  ? 'bg-[#00D4FF]/15 text-[#00D4FF] border border-[#00D4FF]/30'
                  : 'text-slate-300 hover:bg-[#261844] hover:text-white border border-transparent'
              }`}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge ? (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-mono font-bold ${item.badgeTone}`}
                >
                  {item.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[#342454] space-y-3">
        <a
          href="/expert"
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-between rounded-xl border border-[#342454] bg-[#0D081A] px-3 py-2 text-xs font-semibold text-slate-300 hover:border-[#00D4FF]/50 hover:text-white transition"
        >
          <span>Public Host Page</span>
          <ExternalLink className="w-3.5 h-3.5 text-[#00D4FF]" />
        </a>

        <div className="flex items-center justify-between gap-2 px-1">
          <div className="min-w-0">
            <div className="text-xs font-bold text-white truncate">
              {adminProfile.nickname}
            </div>
            <div className="text-[11px] font-mono text-slate-400 truncate">
              {adminProfile.phoneNumber || 'ADMIN'}
            </div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            title="Sign Out"
            className="p-2 rounded-xl border border-[#342454] bg-[#261844] text-slate-300 hover:text-[#F43F5E] hover:border-[#F43F5E]/40 transition"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0D081A] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile / Tablet Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 max-w-[85vw] h-full">{sidebarContent}</div>
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMobileMenuOpen(false)}
            className="flex-1 bg-black/70 backdrop-blur-sm"
          />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-[#0D081A]/90 backdrop-blur-md border-b border-[#342454] px-4 sm:px-6 lg:px-8 py-4">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-xl border border-[#342454] bg-[#1A1030] text-slate-200"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="text-lg sm:text-xl font-extrabold text-white truncate">
                  {pageTitles[activeTab].title}
                </h1>
                <p className="text-xs text-slate-400 truncate">
                  {pageTitles[activeTab].subtitle}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {runtimeConfig.sandboxMode && (
                <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-[#00D4FF]/40 bg-[#00D4FF]/10 px-3 py-1.5 text-[11px] font-bold text-[#00D4FF]">
                  <Sparkles className="w-3 h-3" />
                  Sandbox Mode
                </span>
              )}
              <button
                type="button"
                disabled={refreshing}
                onClick={() => loadAllAdminData(reportStatus)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#342454] bg-[#1A1030] px-3.5 py-2 text-xs font-bold text-slate-200 hover:border-[#00D4FF]/50 hover:text-white disabled:opacity-50 transition"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 text-[#00D4FF] ${refreshing ? 'animate-spin' : ''}`}
                />
                <span>Refresh</span>
              </button>
            </div>
          </div>
        </header>

        {/* Workspace Content */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6">
          <div className="max-w-7xl mx-auto space-y-5">
            {errorBanner && (
              <div className="flex items-center gap-2.5 rounded-2xl border border-[#F43F5E]/40 bg-[#F43F5E]/10 px-4 py-3 text-xs text-rose-200">
                <AlertCircle className="w-4 h-4 text-[#F43F5E] shrink-0" />
                <span>{errorBanner}</span>
              </div>
            )}

            {toast && (
              <div className="flex items-center gap-2.5 rounded-2xl border border-[#10B981]/40 bg-[#10B981]/10 px-4 py-3 text-xs text-emerald-200">
                <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
                <span>{toast}</span>
              </div>
            )}

            {activeTab === 'overview' && (
              <OverviewSection
                overview={overview}
                recentCalls={calls}
                onNavigate={(tab) => setActiveTab(tab)}
              />
            )}

            {activeTab === 'hosts' && (
              <HostsSection
                hosts={hosts}
                onRefresh={() => loadAllAdminData(reportStatus)}
                onToast={showToast}
              />
            )}

            {activeTab === 'payouts' && (
              <PayoutsSection
                payouts={payouts}
                onRefresh={() => loadAllAdminData(reportStatus)}
                onToast={showToast}
              />
            )}

            {activeTab === 'users' && (
              <UsersSection
                users={users}
                onRefresh={() => loadAllAdminData(reportStatus)}
                onToast={showToast}
              />
            )}

            {activeTab === 'reports' && (
              <ReportsSection
                reports={reports}
                reportStatus={reportStatus}
                onStatusFilterChange={(status, items) => {
                  setReportStatus(status);
                  setReports(items);
                }}
                onRefresh={() => loadAllAdminData(reportStatus)}
                onToast={showToast}
              />
            )}

            {activeTab === 'ledger' && (
              <LedgerSection
                calls={calls}
                transactions={transactions}
                onRefresh={() => loadAllAdminData(reportStatus)}
                onToast={showToast}
              />
            )}

            {activeTab === 'catalog' && (
              <CatalogSection
                packages={packages}
                gifts={gifts}
                categories={categories}
                onRefresh={() => loadAllAdminData(reportStatus)}
                onToast={showToast}
              />
            )}

            {activeTab === 'leads' && (
              <LeadsSection
                leads={leads}
                onRefresh={() => loadAllAdminData(reportStatus)}
                onToast={showToast}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
