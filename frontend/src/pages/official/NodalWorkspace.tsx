import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, CheckCircle2, Clock } from 'lucide-react';
import { api } from '../../services/api/client';
import { useAuthStore, useToastStore } from '../../store/useAppStore';

export const NodalWorkspace: React.FC = () => {
  const { user } = useAuthStore();
  const { push } = useToastStore();
  const qc = useQueryClient();

  const { data } = useQuery({
    queryKey: ['nodal-inbox', user?.role],
    queryFn: api.getNodalInbox,
    enabled: Boolean(user?.is_official),
  });

  const handleAdvanceDirective = async (id: string, stage: string) => {
    try {
      await api.advanceDirective(id, stage);
      qc.invalidateQueries({ queryKey: ['nodal-inbox'] });
      push(`Directive updated to ${stage}`, 'success');
    } catch (e: any) {
      push(e.message, 'error');
    }
  };

  if (!user?.is_official) {
    return <div className="text-sm text-slate-600">Switch to Nodal Officer / Official role to access the Nodal Inbox.</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Nodal Officer Inbox, SLA Tracker &amp; Directives</h1>
        <p className="text-xs text-slate-600">
          Mandatory ATR before closure · 7-Stage Executive Directive Closure Loop.
        </p>
      </div>

      {/* Assigned Demands */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <h2 className="font-bold text-slate-900 text-sm">Assigned Citizen Demands ({data?.demands?.length || 0})</h2>
        <div className="space-y-2.5">
          {(data?.demands || []).map((d: any) => (
            <div key={d.id} className="p-3.5 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono font-bold text-slate-600">{d.tracking_id}</span>
                  <span className="px-2 py-0.5 rounded bg-slate-900 text-amber-300 font-bold tabular-nums">
                    Score {Math.round(d.priority_score)}
                  </span>
                  {d.sla_breached ? (
                    <span className="px-2 py-0.5 rounded bg-red-100 text-red-900 font-bold inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" /> SLA BREACHED
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 font-semibold">
                      Due {d.sla_due_at?.slice(0, 10)}
                    </span>
                  )}
                  <span className="text-slate-500 font-semibold">{d.lifecycle_status}</span>
                </div>
                <div className="font-bold text-sm text-slate-900">{d.title}</div>
                <div className="text-xs text-slate-500">
                  {d.signature_count.toLocaleString('en-IN')} signatures · Tier: {d.escalation_tier}
                </div>
              </div>
              <Link
                to={`/official/dossier/DEMAND/${d.id}`}
                className="px-3.5 py-2 rounded-lg bg-[#0B3D91] text-white text-xs font-semibold inline-flex items-center gap-1"
              >
                5-Q Dossier &amp; Draft ATR <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Active 7-Stage Directives */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <h2 className="font-bold text-slate-900 text-sm">Tracked Executive Directives (DIR-2026-XXXX)</h2>
        <div className="space-y-2.5">
          {(data?.directives || []).map((dr: any) => (
            <div key={dr.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <div className="font-mono font-bold text-[#0B3D91]">{dr.directive_code} · {dr.stage}</div>
                <div className="font-bold text-slate-900 text-sm mt-0.5">{dr.title}</div>
                <div className="text-slate-500">Assigned: {dr.assigned_position_id} · Due: {dr.due_date.slice(0, 10)}</div>
              </div>
              {dr.stage !== 'EVIDENCE_VERIFIED_CLOSED' && (
                <button
                  type="button"
                  onClick={() => handleAdvanceDirective(dr.id, 'EVIDENCE_VERIFIED_CLOSED')}
                  className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold inline-flex items-center gap-1"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Mark Evidence Verified &amp; Closed
                </button>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
