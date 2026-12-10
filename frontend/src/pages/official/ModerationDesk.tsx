import React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, ShieldAlert, X } from 'lucide-react';
import { api } from '../../services/api/client';
import { useAuthStore, useToastStore } from '../../store/useAppStore';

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
      push(`Moderation item ${decision}`, 'success');
    } catch (e: any) {
      push(e.message, 'error');
    }
  };

  if (!allowed) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs text-slate-600">
        Switch to <strong>AI Moderator (HITL)</strong> or <strong>Super Admin</strong> via Demo Role Switcher.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900 inline-flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-amber-600" />
          AI Moderation &amp; Citizen Appeal Desk (HITL)
        </h1>
        <p className="text-xs text-slate-600 mt-0.5">
          Art. 19(1)(a) Guardrail: Criticism of government schemes/officials MUST be approved. Reject strictly for threats, obscenity, or hate speech.
        </p>
      </div>

      <div className="space-y-3">
        {queue.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-6 text-center text-xs text-slate-500">
            Moderation queue is clear.
          </div>
        ) : (
          queue.map((item: any) => (
            <div key={item.id} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-slate-600">{item.id}</span>
                  <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold">{item.decision}</span>
                  {item.reason_code && <span className="px-2 py-0.5 rounded bg-red-100 text-red-900 font-semibold">{item.reason_code}</span>}
                  {item.appeal_status === 'REQUESTED' && (
                    <span className="px-2 py-0.5 rounded bg-blue-100 text-[#0B3D91] font-bold">CITIZEN APPEAL (7d SLA)</span>
                  )}
                </div>
                <span className="text-slate-500">Lang: {item.detected_language} · Conf: {Math.round(item.confidence_score * 100)}%</span>
              </div>

              <p className="text-sm text-slate-800 bg-slate-50 p-3 rounded-xl border border-slate-100">{item.snippet || '(Content snippet)'}</p>
              {item.appeal_reason && (
                <div className="text-xs text-[#0B3D91] bg-blue-50 p-2 rounded-lg">
                  <strong>Citizen Appeal Reason:</strong> {item.appeal_reason}
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-xs text-slate-500">Human Decision: <strong>{item.human_decision || 'Pending'}</strong></span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleDecide(item.id, 'APPROVED')}
                    className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" /> Approve &amp; Publish
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDecide(item.id, 'REJECTED')}
                    className="px-3 py-1.5 rounded-lg bg-red-700 text-white text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <X className="w-3.5 h-3.5" /> Uphold Rejection
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
