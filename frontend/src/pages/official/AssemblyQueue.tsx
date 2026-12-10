import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Scale } from 'lucide-react';
import { api } from '../../services/api/client';
import { useAuthStore } from '../../store/useAppStore';
import { CompactDataTable, StatusBadge, StatusMetric } from '../../components/command/CommandPrimitives';

export const AssemblyQueue: React.FC = () => {
  const { user } = useAuthStore();
  const { data: rows = [] } = useQuery({
    queryKey: ['assembly-queue', user?.role],
    queryFn: api.getAssemblyQueue,
    enabled: Boolean(user?.is_official),
  });

  if (!user?.is_official) {
    return <div className="text-xs text-slate-600">Select Assembly Secretariat or Executive role to view 5-Lakh dockets.</div>;
  }

  const eligible = rows.filter((r: any) => r.eligible_for_1day_debate).length;
  const approaching = rows.length - eligible;

  return (
    <div className="space-y-5">
      <h1 className="text-lg sm:text-xl font-bold text-slate-900 inline-flex items-center gap-2">
        <Scale className="w-5 h-5 text-[#0B3D91]" />
        Legislative Assembly Secretariat — 5L Petition Queue
      </h1>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        <StatusMetric label="Eligible (>=5L Debate)" value={eligible} status={eligible ? 'CRITICAL' : 'NORMAL'} />
        <StatusMetric label="Approaching 5L" value={approaching} status={approaching ? 'WARNING' : 'NORMAL'} />
        <StatusMetric label="Total Referred Dockets" value={rows.length} />
      </div>

      <CompactDataTable
        headers={['Petition / Tracking ID', 'Department', 'Verified Signatures', 'Eligibility', 'Actions']}
        rows={rows.map((r: any) => [
          <div key="t" className="max-w-md">
            <div className="font-mono text-[10px] text-slate-500">{r.tracking_id}</div>
            <div className="font-semibold text-slate-900 line-clamp-1">{r.title}</div>
          </div>,
          <span key="d" className="font-mono text-[11px] text-slate-600">{r.department_id}</span>,
          <span key="s" className="font-bold tabular-nums text-slate-900">{r.signature_count.toLocaleString('en-IN')}</span>,
          <StatusBadge key="e" status={r.eligible_for_1day_debate ? 'CRITICAL' : 'WARNING'} compact />,
          <div key="a" className="flex gap-2">
            <Link to={`/official/dossier/DEMAND/${r.id}`} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0B3D91] text-white font-semibold">
              Dossier <ArrowRight className="w-3 h-3" />
            </Link>
            <Link to={`/makkal/${r.id}`} className="px-2 py-1 rounded-lg border border-slate-200 text-slate-700 font-semibold hover:border-[#0B3D91]">
              Petition
            </Link>
          </div>,
        ])}
        emptyText="No petitions currently above 4,00,000 signatures."
      />
    </div>
  );
};
