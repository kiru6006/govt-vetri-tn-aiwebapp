import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Landmark, Scale } from 'lucide-react';
import { api } from '../../services/api/client';
import { useAuthStore } from '../../store/useAppStore';
import { SignatureMilestoneBar } from '../../components/makkal/SignatureMilestoneBar';

export const AssemblyQueue: React.FC = () => {
  const { user } = useAuthStore();
  const { data: rows = [] } = useQuery({
    queryKey: ['assembly-queue', user?.role],
    queryFn: api.getAssemblyQueue,
    enabled: Boolean(user?.is_official),
  });

  if (!user?.is_official) {
    return <div className="text-sm text-slate-600">Switch to Assembly Secretariat or Executive role to view 5-Lakh dockets.</div>;
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900 inline-flex items-center gap-2">
          <Scale className="w-5 h-5 text-[#0B3D91]" />
          Legislative Assembly Secretariat — 5,00,000 Signature 1-Day Discussion Queue
        </h1>
        <p className="text-xs text-slate-600">
          G.O.(Ms) No. 31 Phase III Workflow: Petitions crossing 5,00,000 verified citizen signatures are docketed for dedicated Assembly deliberation.
        </p>
      </div>

      <div className="space-y-3">
        {rows.map((r: any) => (
          <div key={r.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-mono font-bold text-slate-600">{r.tracking_id} · {r.department_id}</span>
              {r.eligible_for_1day_debate ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-900 font-bold border border-emerald-300">
                  <Landmark className="w-3.5 h-3.5" /> Eligible for 1-Day Legislative Assembly Debate
                </span>
              ) : (
                <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 font-bold">
                  Approaching 5,00,000 Threshold
                </span>
              )}
            </div>
            <div className="font-bold text-base text-slate-900">{r.title}</div>
            <SignatureMilestoneBar count={r.signature_count} tier={r.escalation_tier} />
            <div className="flex gap-3 text-xs pt-1">
              <Link to={`/official/dossier/DEMAND/${r.id}`} className="font-semibold text-[#0B3D91] hover:underline">
                Open 5-Q Investigation Dossier →
              </Link>
              <Link to={`/makkal/${r.id}`} className="font-semibold text-slate-600 hover:underline">
                View Public Petition →
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
