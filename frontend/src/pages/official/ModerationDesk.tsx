import React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, ShieldAlert, X } from 'lucide-react';
import { api } from '../../services/api/client';
import { useAuthStore, useToastStore } from '../../store/useAppStore';
import { CompactDataTable, StatusBadge, StatusMetric } from '../../components/command/CommandPrimitives';

export const ModerationDesk: React.FC = () => {
  const { user } = useAuthStore();
  const { push } = useToastStore();
  const qc = useQueryClient();

  const allowed = user && ['AI_MODERATOR', 'DEPT_ADMIN_DPMU', 'SUPER_ADMIN'].includes(user.role);
  const { data: queue = [] } = useQuery({
    queryKey: ['mod-queue', user?.role],
    queryFn: api.getModerationQueue,
    enabled: Boolean(allowed),
  });

  const handleDecide = async (id: string, decision: 'APPROVED' | 'REJECTED') => {
    try {
      await api.decideModeration(id, decision, `Reviewed by ${user?.full_name}`);
      qc.invalidateQueries({ queryKey: ['mod-queue'] });
      qc.invalidateQueries({ queryKey: ['command-summary'] });
      push(`Moderation item ${decision}`, 'success');
    } catch (e: any) {
      push(e.message, 'error');
    }
  };

  if (!allowed) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-6 text-center text-xs text-slate-600">
        Select <strong>AI Moderator</strong> or <strong>Super Admin</strong> role.
      </div>
    );
  }

  const pending = queue.filter((q: any) => !q.human_decision).length;
  const appeals = queue.filter((q: any) => q.appeal_status === 'REQUESTED').length;
  const highRisk = queue.filter((q: any) => q.decision === 'AUTO_REJECTED').length;
  const reviewed = queue.length - pending;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-lg sm:text-xl font-bold text-slate-900 inline-flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-[#92400E]" />
          Moderation &amp; Appeals Desk (HITL)
        </h1>
        <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg">
          Art. 19(1)(a) Policy: Approve civic criticism · Reject threats/obscenity only
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <StatusMetric label="Pending Review" value={pending} status={pending ? 'WARNING' : 'NORMAL'} />
        <StatusMetric label="Citizen Appeals" value={appeals} status={appeals ? 'CRITICAL' : 'NORMAL'} />
        <StatusMetric label="High-Risk Flagged" value={highRisk} status={highRisk ? 'CRITICAL' : 'NORMAL'} />
        <StatusMetric label="Reviewed" value={reviewed} />
      </div>

      <CompactDataTable
        headers={['Item / Snippet', 'Reason', 'Lang / Conf', 'Outcome', 'Actions']}
        rows={queue.map((item: any) => [
          <div key="s" className="max-w-md">
            <div className="font-mono text-[10px] text-slate-500">{item.id} · {item.entity_type}</div>
            <div className="text-slate-900 font-medium line-clamp-2">{item.snippet || '(Content snippet)'}</div>
            {item.appeal_reason && (
              <div className="text-[11px] text-[#0B3D91] mt-0.5">Appeal: {item.appeal_reason}</div>
            )}
          </div>,
          <div key="r" className="space-y-1">
            <StatusBadge status={item.decision === 'AUTO_REJECTED' ? 'CRITICAL' : 'WARNING'} compact />
            {item.reason_code && <div className="font-mono text-[10px] text-slate-600">{item.reason_code}</div>}
          </div>,
          <span key="l" className="tabular-nums text-slate-600">{item.detected_language} · {Math.round((item.confidence_score || 0) * 100)}%</span>,
          <span key="o" className="font-semibold text-slate-800">{item.human_decision || 'Pending'}</span>,
          <div key="a" className="flex gap-1.5">
            <button
              type="button"
              onClick={() => handleDecide(item.id, 'APPROVED')}
              className="px-2.5 py-1 rounded-lg bg-emerald-700 text-white font-semibold inline-flex items-center gap-1"
            >
              <Check className="w-3 h-3" /> Approve
            </button>
            <button
              type="button"
              onClick={() => handleDecide(item.id, 'REJECTED')}
              className="px-2.5 py-1 rounded-lg bg-red-700 text-white font-semibold inline-flex items-center gap-1"
            >
              <X className="w-3 h-3" /> Reject
            </button>
          </div>,
        ])}
        emptyText="Moderation queue is clear."
      />
    </div>
  );
};
