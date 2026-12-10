import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { api } from '../../services/api/client';
import { useAuthStore, useToastStore } from '../../store/useAppStore';
import { ScopeBanner } from '../../components/common/RoleGuardsAndBanners';
import { CompactDataTable, StatusBadge, StatusMetric } from '../../components/command/CommandPrimitives';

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
      qc.invalidateQueries({ queryKey: ['command-summary'] });
      push(`Directive updated to ${stage}`, 'success');
    } catch (e: any) {
      push(e.message, 'error');
    }
  };

  if (!user?.is_official) {
    return <div className="text-xs text-slate-600">Select Nodal Officer / Official role to open Nodal Inbox.</div>;
  }

  const demands = data?.demands || [];
  const directives = data?.directives || [];
  const overdue = demands.filter((d: any) => d.sla_breached).length;
  const completed = demands.filter((d: any) => ['ATR_PUBLISHED', 'CLOSED'].includes(d.lifecycle_status)).length;
  const pending = demands.length - completed;
  const openDirectives = directives.filter((dr: any) => dr.stage !== 'EVIDENCE_VERIFIED_CLOSED').length;

  return (
    <div className="space-y-5">
      <ScopeBanner />

      <h1 className="text-lg sm:text-xl font-bold text-slate-900">Nodal Officer Inbox &amp; Directives</h1>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        <StatusMetric label="Assigned Tasks" value={demands.length} />
        <StatusMetric label="Overdue (SLA)" value={overdue} status={overdue ? 'CRITICAL' : 'NORMAL'} />
        <StatusMetric label="In Progress" value={pending} status={pending ? 'WARNING' : 'NORMAL'} />
        <StatusMetric label="Completed / ATR" value={completed} />
        <StatusMetric label="Open Directives" value={openDirectives} status={openDirectives ? 'WARNING' : 'NORMAL'} />
      </div>

      {/* Assigned Demands Table */}
      <section className="space-y-2">
        <h2 className="font-bold text-slate-900 text-sm">Assigned Citizen Demands ({demands.length})</h2>
        <CompactDataTable
          headers={['Tracking ID / Issue', 'Priority', 'Signatures', 'SLA / Status', 'Action']}
          rows={demands.map((d: any) => [
            <div key="t" className="max-w-sm">
              <div className="font-mono text-[10px] text-slate-500">{d.tracking_id} · {d.lifecycle_status}</div>
              <div className="font-semibold text-slate-900 line-clamp-1">{d.title}</div>
            </div>,
            <span key="p" className="font-bold tabular-nums">{Math.round(d.priority_score)}/100</span>,
            <span key="s" className="tabular-nums">{d.signature_count.toLocaleString('en-IN')}</span>,
            <div key="sla" className="flex items-center gap-1.5">
              <StatusBadge status={d.sla_breached ? 'CRITICAL' : ['ATR_PUBLISHED', 'CLOSED'].includes(d.lifecycle_status) ? 'COMPLETED' : 'NORMAL'} compact />
              <span className="text-[11px] text-slate-500 tabular-nums">{d.sla_breached ? 'Breached' : d.sla_due_at?.slice(0, 10)}</span>
            </div>,
            <Link
              key="a"
              to={`/official/dossier/DEMAND/${d.id}`}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0B3D91] text-white font-semibold"
            >
              Dossier &amp; ATR <ArrowRight className="w-3 h-3" />
            </Link>,
          ])}
          emptyText="No assigned citizen demands in scope."
        />
      </section>

      {/* Active Directives Table */}
      <section className="space-y-2">
        <h2 className="font-bold text-slate-900 text-sm">Executive Directives ({directives.length})</h2>
        <CompactDataTable
          headers={['Code / Title', 'Assigned Position', 'Due Date', 'Stage', 'Action']}
          rows={directives.map((dr: any) => [
            <div key="t" className="max-w-sm">
              <div className="font-mono text-[10px] text-[#0B3D91] font-bold">{dr.directive_code}</div>
              <div className="font-semibold text-slate-900 line-clamp-1">{dr.title}</div>
            </div>,
            <span key="pos" className="font-mono text-[11px] text-slate-600">{dr.assigned_position_id}</span>,
            <span key="due" className="tabular-nums text-slate-700">{dr.due_date?.slice(0, 10)}</span>,
            <StatusBadge key="st" status={dr.stage === 'EVIDENCE_VERIFIED_CLOSED' ? 'COMPLETED' : dr.readiness_status} compact />,
            dr.stage !== 'EVIDENCE_VERIFIED_CLOSED' ? (
              <button
                key="btn"
                type="button"
                onClick={() => handleAdvanceDirective(dr.id, 'EVIDENCE_VERIFIED_CLOSED')}
                className="px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold inline-flex items-center gap-1"
              >
                <CheckCircle2 className="w-3 h-3" /> Verify &amp; Close
              </button>
            ) : (
              <span key="done" className="text-[11px] text-[#166534] font-semibold">Closed</span>
            ),
          ])}
          emptyText="No active directives."
        />
      </section>
    </div>
  );
};
