import React from 'react';
import { Navigate } from 'react-router-dom';
import { Clock, Shield, Sparkles } from 'lucide-react';
import { useAuthStore } from '../../store/useAppStore';
import { can, getScopeSummary } from '../../auth/policy';

export const RouteGuard: React.FC<{ capability: string; children: React.ReactNode }> = ({ capability, children }) => {
  const { user } = useAuthStore();
  if (!can(user, capability)) {
    return <Navigate to="/forbidden" replace />;
  }
  return <>{children}</>;
};

export const ScopeBanner: React.FC = () => {
  const { user } = useAuthStore();
  return (
    <div className="bg-slate-900 text-slate-100 rounded-xl px-3.5 py-2 text-xs flex flex-wrap items-center justify-between gap-2 border border-slate-700">
      <span className="inline-flex items-center gap-1.5 font-semibold">
        <Shield className="w-3.5 h-3.5 text-amber-300 shrink-0" />
        <span>Showing: {getScopeSummary(user)}</span>
      </span>
      <span className="text-[11px] text-amber-300 font-mono">
        Role: {user?.role || 'ANONYMOUS'} · Synthetic Demo Data
      </span>
    </div>
  );
};

export const SLATimer: React.FC<{ breached?: boolean; dueAt?: string | null; confirmed?: boolean }> = ({
  breached,
  dueAt,
  confirmed = false,
}) => {
  if (!confirmed) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 text-[#92400E] font-semibold text-[11px]">
        <Clock className="w-3 h-3" />
        {breached ? 'Indicative Overdue · SLA pending GoTN confirmation (Q-003)' : 'SLA pending GoTN confirmation (Q-003)'}
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-bold text-[11px] ${
        breached ? 'bg-red-100 text-red-900' : 'bg-emerald-100 text-[#166534]'
      }`}
    >
      <Clock className="w-3 h-3" />
      {breached ? 'SLA BREACHED' : `Due ${dueAt?.slice(0, 10) || 'TBD'}`}
    </span>
  );
};

export const AIDraftLabel: React.FC = () => (
  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 text-[#92400E] border border-amber-300 font-bold text-[10px]">
    <Sparkles className="w-3 h-3" /> AI DRAFT — OFFICER REVIEW REQUIRED
  </span>
);
