import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  BarChart3,
  Bell,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Eye,
  FilePenLine,
  FileText,
  FolderKanban,
  Home,
  Landmark,
  LogIn,
  LogOut,
  MessageSquarePlus,
  RotateCcw,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { useA11yStore, useAuthStore, useCopilotStore, useToastStore } from '../../store/useAppStore';
import { api } from '../../services/api/client';
import { resetDemoState } from '../../services/api/offlineAdapter';
import { can, getLandingRoute } from '../../auth/policy';
import { FloatingVetriCopilot } from '../ai/FloatingVetriCopilot';

const DEMO_ROLES = [
  { id: 'ANONYMOUS', label: 'Guest (Read-Only)', short: 'Guest', icon: Eye },
  { id: 'CITIZEN_VERIFIED', label: 'Verified Citizen (e-KYC)', short: 'Citizen', icon: ShieldCheck },
  { id: 'CITIZEN_REGISTERED', label: 'Citizen (OTP Only)', short: 'OTP User', icon: UserCheck },
  { id: 'NODAL_OFFICER', label: 'Dept Nodal Officer (MAWS)', short: 'Nodal', icon: ClipboardCheck },
  { id: 'DISTRICT_COLLECTOR', label: 'District Collector (Madurai)', short: 'Collector', icon: Landmark },
  { id: 'EXECUTIVE_VIEWER', label: 'CMO / Executive Viewer', short: 'CMO/Exec', icon: BarChart3 },
  { id: 'AI_MODERATOR', label: 'AI Moderator (HITL)', short: 'Moderator', icon: ShieldAlert },
  { id: 'CONTENT_ADMIN', label: 'Content Admin (Draft Only)', short: 'Draft CMS', icon: FilePenLine },
  { id: 'DEPT_ADMIN_DPMU', label: 'DPMU CMS Admin', short: 'DPMU', icon: FileText },
  { id: 'LA_SECRETARIAT', label: 'Assembly Secretariat (5L)', short: 'Assembly', icon: Scale },
  { id: 'SUPER_ADMIN', label: 'Super Admin (TNeGA)', short: 'Admin', icon: Sliders },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { user, setSession, logout, authModalOpen, setAuthModalOpen } = useAuthStore();
  const { fontScale, setFontScale, highContrast, toggleHighContrast, lang, setLang } = useA11yStore();
  const { toasts, push, dismiss } = useToastStore();
  const { setOpen: setCopilotOpen } = useCopilotStore();

  const [notifOpen, setNotifOpen] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const roleMenuRef = useRef<HTMLDivElement>(null);
  const [mobile, setMobile] = useState('9000000001');
  const [otp, setOtp] = useState('123456');
  const [fullName, setFullName] = useState('Karthik Velu');
  const [consent, setConsent] = useState(false); // ETH-04: Never pre-tick consent
  const [otpSent, setOtpSent] = useState(false);
  const [vid, setVid] = useState('9840123456789012');

  const isOfficialRoute = location.pathname.startsWith('/official');
  const isOfficialUser = Boolean(user?.is_official);

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications', user?.id],
    queryFn: api.getNotifications,
    enabled: Boolean(user),
    refetchInterval: 30000,
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCopilotOpen(true);
      }
      if (e.key === 'Escape') setRoleMenuOpen(false);
    };
    const onClickOutside = (e: MouseEvent) => {
      if (roleMenuRef.current && !roleMenuRef.current.contains(e.target as Node)) {
        setRoleMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, [setCopilotOpen]);

  const currentRoleObj = DEMO_ROLES.find((r) => r.id === (user?.role || 'ANONYMOUS')) || DEMO_ROLES[0];
  const CurrentRoleIcon = currentRoleObj.icon;

  const handleRoleSwitch = async (role: string) => {
    try {
      const res = await api.demoSwitch(role);
      // Clear React Query cache completely on persona switch (zero cross-persona cache leak)
      qc.clear();
      setSession(res.access_token || null, res.user || null);
      push(`Switched active role to ${role}`, 'success');
      navigate(getLandingRoute(res.user?.role || 'ANONYMOUS'));
    } catch (e: any) {
      push(e.message, 'error');
    }
  };

  const handleResetDemo = () => {
    resetDemoState();
    qc.clear();
    push('Demo fixtures reset to clean initial state.', 'info');
  };

  const handleRequestOtp = async () => {
    try {
      const res = await api.requestOtp(mobile);
      setOtpSent(true);
      push(res.message_en, 'info');
    } catch (e: any) {
      push(e.message, 'error');
    }
  };

  const handleVerifyOtp = async () => {
    try {
      const res = await api.verifyOtp({ mobile, otp, full_name: fullName, consent_granted: consent });
      setSession(res.access_token, res.user);
      setAuthModalOpen(false);
      qc.invalidateQueries();
      push('Signed in via Mobile OTP. Complete e-KYC to sign 10K/5L petitions.', 'success');
    } catch (e: any) {
      push(e.message, 'error');
    }
  };

  const handleVerifyEkyc = async () => {
    try {
      const res = await api.verifyEkyc(vid, 'AADHAAR_EKYC');
      setSession(res.access_token, res.user);
      setAuthModalOpen(false);
      qc.invalidateQueries();
      push('Tokenized e-KYC Verified! You can now sign 10K / 5L petitions.', 'success');
    } catch (e: any) {
      push(e.message, 'error');
    }
  };

  const publicNav = [
    { to: '/', label: t('navHome'), icon: Home },
    { to: '/ask-ai', label: 'Ask Vetri AI', icon: Sparkles },
    { to: '/vetri', label: t('navVetri'), icon: FolderKanban },
    { to: '/makkal', label: t('navMakkal'), icon: MessageSquarePlus },
    { to: '/departments', label: t('navDepts'), icon: Building2 },
    { to: '/directories', label: 'Directories & Legal', icon: FileText },
    { to: '/citizen/dashboard', label: 'My Dashboard', icon: UserCheck },
  ];

  const officialNavAll = [
    { to: '/ask-ai', label: 'Ask Vetri AI', icon: Sparkles, cap: 'public:read' },
    { to: '/official/cockpit', label: t('navCockpit'), icon: AlertTriangle, cap: 'cockpit:read' },
    { to: '/official/executive', label: 'Executive Analytics', icon: FolderKanban, cap: 'analytics:read' },
    { to: '/official/accountability', label: 'Accountability & Field', icon: CheckCircle2, cap: 'field:verify' },
    { to: '/official/nodal', label: t('navNodal'), icon: ClipboardCheck, cap: 'nodal:inbox' },
    { to: '/official/moderation', label: t('navModeration'), icon: ShieldAlert, cap: 'moderation:read' },
    { to: '/official/cms', label: t('navCms'), icon: FileText, cap: 'cms:read' },
    { to: '/official/assembly', label: t('navAssembly'), icon: Scale, cap: 'assembly:read' },
    { to: '/official/admin', label: 'Governance & Audit', icon: ShieldCheck, cap: 'audit:read' },
  ];
  const officialNav = officialNavAll.filter((item) => can(user, item.cap));

  const activeNav = isOfficialRoute && isOfficialUser ? officialNav : publicNav;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* GIGW 3.0 Mandatory Accessibility Utility Bar */}
      <div className="bg-slate-900 text-slate-100 text-xs border-b border-slate-700">
        <div className="max-w-7xl mx-auto px-3 py-1.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <a
              href="#main-content"
              className="underline hover:text-amber-300 focus:text-amber-300 font-medium"
            >
              {t('skipMain')}
            </a>
            <span className="hidden sm:inline text-slate-400">|</span>
            <span className="hidden sm:inline font-medium text-slate-200">
              {t('govtTitle')} · தமிழ்நாடு அரசு
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Font Size Switcher */}
            <div className="inline-flex items-center rounded border border-slate-600 overflow-hidden" role="group" aria-label="Font size">
              {[
                { label: 'A-', scale: 0.9 },
                { label: 'A', scale: 1 },
                { label: 'A+', scale: 1.15 },
              ].map((btn) => (
                <button
                  key={btn.label}
                  type="button"
                  onClick={() => setFontScale(btn.scale)}
                  className={`px-2 py-0.5 text-xs font-semibold ${
                    fontScale === btn.scale ? 'bg-amber-500 text-slate-950' : 'hover:bg-slate-700'
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>

            {/* High Contrast Toggle */}
            <button
              type="button"
              onClick={toggleHighContrast}
              aria-pressed={highContrast}
              className={`px-2 py-0.5 rounded border text-xs font-medium inline-flex items-center gap-1 ${
                highContrast
                  ? 'bg-amber-400 text-black border-amber-400'
                  : 'border-slate-600 hover:bg-slate-700'
              }`}
            >
              <Eye className="w-3 h-3" />
              {t('highContrast')}
            </button>

            {/* Bilingual Language Switcher */}
            <button
              type="button"
              onClick={() => setLang(lang === 'en' ? 'ta' : 'en')}
              className="px-2.5 py-0.5 rounded bg-blue-700 hover:bg-blue-600 text-white font-semibold border border-blue-500"
            >
              {lang === 'en' ? 'தமிழ்' : 'English'}
            </button>

            {/* Dynamic Icon + Label Role Switcher & Reset (Hidden in Production) */}
            {import.meta.env.VITE_APP_ENV !== 'production' && (
              <>
                <div className="relative" ref={roleMenuRef}>
                  <button
                    type="button"
                    aria-label={`Switch Demo Role (Current: ${currentRoleObj.label})`}
                    aria-expanded={roleMenuOpen}
                    aria-haspopup="menu"
                    onClick={() => setRoleMenuOpen((o) => !o)}
                    className="inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-600 rounded px-2 py-1 text-xs font-medium"
                  >
                    <CurrentRoleIcon className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden sm:inline max-w-[130px] truncate">{currentRoleObj.short}</span>
                    <ChevronDown className="w-3 h-3 opacity-80 shrink-0" />
                  </button>

                  {roleMenuOpen && (
                    <div
                      role="menu"
                      aria-label="Demo Role Switcher"
                      className="absolute right-0 mt-1.5 w-64 bg-white text-slate-900 rounded-xl shadow-2xl border border-slate-200 py-1.5 z-50 max-h-[70vh] overflow-y-auto"
                    >
                      <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                        Switch Active Persona
                      </div>
                      {DEMO_ROLES.map((r) => {
                        const RoleIcon = r.icon;
                        const selected = r.id === (user?.role || 'ANONYMOUS');
                        return (
                          <button
                            key={r.id}
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setRoleMenuOpen(false);
                              handleRoleSwitch(r.id);
                            }}
                            className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 hover:bg-blue-50 ${
                              selected ? 'bg-blue-50 text-[#0B3D91] font-bold' : 'text-slate-700 font-medium'
                            }`}
                          >
                            <span className="inline-flex items-center gap-2 min-w-0">
                              <RoleIcon className={`w-4 h-4 shrink-0 ${selected ? 'text-[#0B3D91]' : 'text-slate-500'}`} />
                              <span className="truncate">{r.label}</span>
                            </span>
                            {selected && <Check className="w-3.5 h-3.5 text-[#0B3D91] shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  aria-label="Reset Demo Data"
                  title="Reset Demo Data"
                  onClick={handleResetDemo}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-600 hover:bg-slate-700 text-[11px] text-slate-200"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span className="hidden md:inline">Reset</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Demo / Seed Provenance Banner (Hidden in Production) */}
      {import.meta.env.VITE_APP_ENV !== 'production' && (
        <div className="bg-amber-100 border-b border-amber-300 text-[#92400E] text-xs px-3 py-1.5 text-center font-semibold">
          DEMO / SEED DATA ACTIVE — Sample Government of Tamil Nadu records shown for review. Statutory SLA timelines pending GoTN confirmation (Q-003).
        </div>
      )}

      {/* Main Civic Header */}
      <header className="bg-[#0B3D91] text-white shadow-sm sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 py-3 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-white/10 border border-white/25 flex items-center justify-center shrink-0">
              <Landmark className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-sm sm:text-base leading-tight truncate">
                {t('platformName')}
              </div>
              <div className="text-[11px] text-blue-100 truncate hidden sm:block">
                {t('platformSub')}
              </div>
            </div>
          </Link>

          <div className="flex items-center gap-2 shrink-0">
            {/* Dual-Workspace Switcher for Official Roles */}
            {isOfficialUser && (
              <div className="hidden md:inline-flex bg-blue-950/60 p-1 rounded-lg border border-blue-700 text-xs">
                <button
                  type="button"
                  onClick={() => navigate('/')}
                  className={`px-2.5 py-1 rounded-md font-medium ${
                    !isOfficialRoute ? 'bg-white text-[#0B3D91]' : 'text-blue-100 hover:text-white'
                  }`}
                >
                  {t('publicView')}
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/official/cockpit')}
                  className={`px-2.5 py-1 rounded-md font-medium ${
                    isOfficialRoute ? 'bg-amber-400 text-slate-950 font-semibold' : 'text-blue-100 hover:text-white'
                  }`}
                >
                  {t('officialCockpit')}
                </button>
              </div>
            )}

            {/* Copilot Trigger */}
            <button
              type="button"
              onClick={() => setCopilotOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold min-h-[38px]"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t('aiCopilot')}</span>
            </button>

            {/* Notifications */}
            {user && (
              <div className="relative">
                <button
                  type="button"
                  aria-label="Notifications"
                  onClick={() => setNotifOpen((o) => !o)}
                  className="relative p-2 rounded-lg bg-white/10 hover:bg-white/20 min-h-[38px] min-w-[38px] flex items-center justify-center"
                >
                  <Bell className="w-4 h-4" />
                  {notifications.length > 0 && (
                    <span className="absolute -top-1 -right-1 bg-amber-400 text-slate-950 text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                      {notifications.length}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 bg-white text-slate-900 rounded-xl shadow-xl border border-slate-200 p-3 z-50">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                      <span className="font-semibold text-xs uppercase tracking-wide text-slate-500">
                        Status & ATR Alerts
                      </span>
                      <button type="button" onClick={() => setNotifOpen(false)} aria-label="Close notifications">
                        <X className="w-4 h-4 text-slate-400" />
                      </button>
                    </div>
                    <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto mt-1">
                      {notifications.length === 0 ? (
                        <p className="text-xs text-slate-500 py-4 text-center">No notifications yet.</p>
                      ) : (
                        notifications.map((n: any) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              setNotifOpen(false);
                              if (n.deep_link) navigate(n.deep_link);
                            }}
                            className="w-full text-left py-2.5 hover:bg-slate-50 px-1 rounded"
                          >
                            <div className="text-xs font-semibold text-slate-800">
                              {lang === 'ta' && n.title_ta ? n.title_ta : n.title_en}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                              {lang === 'ta' && n.body_ta ? n.body_ta : n.body_en}
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Auth Button */}
            {user ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium min-h-[38px]"
                >
                  {user.is_kyc_verified ? (
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                  ) : (
                    <UserCheck className="w-3.5 h-3.5 text-amber-300" />
                  )}
                  <span className="max-w-[120px] truncate">{user.full_name}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    navigate('/');
                  }}
                  aria-label={t('signOut')}
                  className="p-2 rounded-lg bg-white/10 hover:bg-white/20 min-h-[38px] min-w-[38px] flex items-center justify-center"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white text-[#0B3D91] hover:bg-blue-50 text-xs font-semibold min-h-[38px]"
              >
                <LogIn className="w-3.5 h-3.5" />
                {t('signIn')}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Layout: Sidebar (Desktop) + Content */}
      <div className="flex-1 max-w-7xl w-full mx-auto flex">
        <aside className="hidden lg:flex flex-col w-60 shrink-0 border-r border-slate-200 bg-white px-3 py-4 gap-1">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 px-3 mb-1">
            {isOfficialRoute && isOfficialUser ? 'Official Action Workspace' : 'Citizen Civic Portal'}
          </div>
          {activeNav.map((item) => {
            const Icon = item.icon;
            const active =
              item.to === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                  active
                    ? 'bg-[#0B3D91] text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          {isOfficialUser && (
            <div className="mt-4 pt-4 border-t border-slate-200">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 px-3 mb-1">
                Switch Workspace
              </div>
              <button
                type="button"
                onClick={() => navigate(isOfficialRoute ? '/' : '/official/cockpit')}
                className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-[#0B3D91] bg-blue-50 hover:bg-blue-100"
              >
                {isOfficialRoute ? '← Go to Public Citizen Portal' : '→ Open Official Action Cockpit'}
              </button>
            </div>
          )}
        </aside>

        <main id="main-content" className="flex-1 min-w-0 px-3 sm:px-6 py-5 pb-24 lg:pb-8 flex flex-col">
          <div className="flex-1">{children}</div>
          <footer className="mt-10 pt-4 border-t border-slate-200 text-[11px] text-slate-600 flex flex-wrap items-center justify-between gap-2">
            <div>
              <strong>Grievance Officer (DPDP Act 2023):</strong> grievance.vetri@tn.gov.in · 044-2567-1100
            </div>
            <div className="flex flex-wrap gap-3 font-medium">
              <Link to="/privacy-rights" className="text-[#0B3D91] hover:underline">DPDP Privacy Rights</Link>
              <Link to="/vetri" className="hover:underline">Vetri TN</Link>
              <Link to="/makkal" className="hover:underline">Makkal Arangam</Link>
              <Link to="/departments" className="hover:underline">Departments (KYG)</Link>
            </div>
          </footer>
        </main>
      </div>

      {/* Dynamic Mobile/Tablet Bottom Nav (< lg): Icon-only on mobile (<640px), Icon+Label on tablet (sm–lg) */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur border-t border-slate-200 z-30 flex items-center justify-around px-1"
      >
        {(isOfficialUser
          ? [publicNav[0], publicNav[1], publicNav[2], publicNav[3], officialNav[1] || officialNav[0]]
          : [publicNav[0], publicNav[1], publicNav[2], publicNav[3], publicNav[4]]
        )
          .filter(Boolean)
          .map((item) => {
            const Icon = item.icon;
            const active =
              item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-label={item.label}
                title={item.label}
                className={`flex-1 flex flex-col items-center justify-center py-2.5 sm:py-2 min-h-[52px] transition relative ${
                  active ? 'text-[#0B3D91] font-semibold' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {active && (
                  <span className="absolute top-0 inset-x-4 h-0.5 rounded-full bg-[#0B3D91]" aria-hidden="true" />
                )}
                <Icon className="w-5 h-5" />
                <span className="sr-only sm:not-sr-only sm:block sm:mt-0.5 text-[11px] truncate max-w-[88px]">
                  {item.label}
                </span>
              </Link>
            );
          })}
      </nav>

      {/* Citizen Auth & Tokenized e-KYC Modal */}
      {authModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="font-bold text-slate-900 text-lg">Citizen Identity &amp; e-KYC</h2>
              <button type="button" onClick={() => setAuthModalOpen(false)} aria-label="Close modal">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            {!user ? (
              <div className="space-y-3 mt-4">
                <p className="text-xs text-slate-600">
                  Public browsing is open. Per G.O.(Ms) No. 31 anti-anonymity policy, sign in via Mobile OTP or TN-SSO to submit demands, ratings, or sign petitions.
                </p>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                  <input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Number</label>
                  <div className="flex gap-2">
                    <input
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    />
                    <button
                      type="button"
                      onClick={handleRequestOtp}
                      className="px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold"
                    >
                      Send OTP
                    </button>
                  </div>
                </div>
                {otpSent && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Enter OTP (Demo: 123456)</label>
                    <input
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                )}
                <label className="flex items-start gap-2 text-xs text-slate-600">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>I consent under DPDP Act 2023 to verify my identity (raw Aadhaar is never stored).</span>
                </label>
                <button
                  type="button"
                  onClick={handleVerifyOtp}
                  className="w-full py-2.5 rounded-lg bg-[#0B3D91] hover:bg-blue-900 text-white text-sm font-semibold"
                >
                  Verify OTP &amp; Continue
                </button>
                <div className="pt-2 border-t border-slate-100 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      handleRoleSwitch('CITIZEN_VERIFIED');
                      setAuthModalOpen(false);
                    }}
                    className="text-xs font-semibold text-[#0B3D91] underline"
                  >
                    Quick Demo: Sign in as e-KYC Verified Citizen
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4 mt-4">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                  <div className="font-semibold text-slate-900">{user.full_name}</div>
                  <div className="text-slate-600">Role: {user.role} · Mobile: {user.mobile_masked}</div>
                  <div className="flex items-center gap-1.5 font-semibold">
                    {user.is_kyc_verified ? (
                      <span className="text-emerald-700 inline-flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4" /> Tokenized e-KYC Verified (Eligible for 10K/5L Signing)
                      </span>
                    ) : (
                      <span className="text-amber-700">OTP Only — Complete Tokenized e-KYC to sign petitions</span>
                    )}
                  </div>
                </div>
                {!user.is_kyc_verified && (
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-slate-700">
                      Aadhaar VID / TN-SSO Token (Hashed — Never Stored Raw)
                    </label>
                    <input
                      value={vid}
                      onChange={(e) => setVid(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    />
                    <button
                      type="button"
                      onClick={handleVerifyEkyc}
                      className="w-full py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold"
                    >
                      Complete Tokenized e-KYC
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Toast Stack */}
      <div className="fixed bottom-16 lg:bottom-5 left-4 z-50 space-y-2 max-w-sm" aria-live="polite">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`px-4 py-2.5 rounded-xl shadow-lg border text-xs font-medium flex items-center justify-between gap-3 ${
              toast.type === 'error'
                ? 'bg-red-50 border-red-300 text-red-900'
                : toast.type === 'success'
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                : 'bg-slate-900 border-slate-700 text-white'
            }`}
          >
            <span>{toast.message}</span>
            <button type="button" onClick={() => dismiss(toast.id)} aria-label="Dismiss">
              <X className="w-3.5 h-3.5 opacity-70" />
            </button>
          </div>
        ))}
      </div>

      {/* Floating Dual-Persona Vetri AI Copilot */}
      <FloatingVetriCopilot />
    </div>
  );
};
