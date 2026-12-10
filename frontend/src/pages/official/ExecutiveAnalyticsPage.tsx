import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, Download, Info, ShieldAlert } from 'lucide-react';
import { api } from '../../services/api/client';
import { useAuthStore, useToastStore } from '../../store/useAppStore';

export const ExecutiveAnalyticsPage: React.FC = () => {
  const { user } = useAuthStore();
  const { push } = useToastStore();

  const { data } = useQuery({
    queryKey: ['exec-analytics', user?.role],
    queryFn: api.getExecutiveAnalytics,
    enabled: Boolean(user?.is_official),
  });

  if (!user?.is_official) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs text-slate-600">
        <ShieldAlert className="w-7 h-7 text-[#92400E] mx-auto mb-2" />
        Switch to CMO / Collector / Nodal Officer to access Role-Scoped Executive Analytics.
      </div>
    );
  }

  const handleExportCsv = () => {
    window.open('/api/v1/analytics/export?scope=demands', '_blank');
    push('Audited CSV export triggered (EXPORT_EXECUTED logged).', 'success');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 inline-flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#0B3D91]" />
            Executive Analytics &amp; Metric Dictionary (G.O. 3(d))
          </h1>
          <p className="text-xs text-slate-600">
            Role-scoped ({data?.scope_role}) · Zero citizen PII · Every metric links directly to an action queue.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B3D91] text-white text-xs font-semibold min-h-[40px]"
        >
          <Download className="w-4 h-4" /> Audited CSV Export
        </button>
      </div>

      {data?.sla_note && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-[#92400E] text-xs font-semibold flex items-center gap-2">
          <Info className="w-4 h-4 shrink-0" />
          {data.sla_note}
        </div>
      )}

      {/* Actionable KPI Tiles (every tile drills down) */}
      {data && (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {[
            { label: 'Active Demands (AN-001)', val: data.kpis.active_demands, to: '/official/nodal' },
            { label: 'SLA Breached (AN-005)', val: data.kpis.sla_breached, to: '/official/cockpit' },
            { label: '10K Tier-1 Petitions (AN-002)', val: data.kpis.tier1_10k_petitions, to: '/official/cockpit' },
            { label: '5L Assembly Petitions (AN-003)', val: data.kpis.tier2_5l_petitions, to: '/official/assembly' },
            { label: 'Published ATRs (AN-006)', val: data.kpis.published_atrs, to: '/official/nodal' },
            { label: 'Critical Gaps >=65 (AN-007)', val: data.kpis.open_critical_gaps, to: '/official/cockpit' },
          ].map((k) => (
            <Link
              key={k.label}
              to={k.to}
              className="bg-white rounded-xl border border-slate-200 hover:border-[#0B3D91] p-4 transition"
            >
              <div className="text-[11px] font-semibold text-slate-500">{k.label}</div>
              <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{k.val}</div>
              <div className="text-[11px] text-[#0B3D91] font-semibold mt-1">Open Worklist →</div>
            </Link>
          ))}
        </div>
      )}

      {/* Aggregate Sentiment (Zero PII) */}
      {data?.sentiment_aggregate && (
        <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
          <h2 className="font-bold text-sm text-slate-900">Aggregate Citizen Sentiment (AN-004 · Zero Individual Exposure)</h2>
          <div className="grid grid-cols-3 gap-3 text-center text-xs">
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-[#166534] font-bold">
              Positive: {data.sentiment_aggregate.positive}
            </div>
            <div className="p-3 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 font-bold">
              Neutral: {data.sentiment_aggregate.neutral}
            </div>
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-900 font-bold">
              Negative: {data.sentiment_aggregate.negative}
            </div>
          </div>
        </section>
      )}

      {/* Metric Dictionary */}
      {data?.metrics_dictionary && (
        <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
          <h2 className="font-bold text-sm text-slate-900">Canonical Metric Dictionary</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3">ID</th>
                  <th className="py-2 pr-3">Metric</th>
                  <th className="py-2 pr-3">Formula / Source</th>
                  <th className="py-2">Owner</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.metrics_dictionary.map((m: any) => (
                  <tr key={m.id}>
                    <td className="py-2 pr-3 font-mono font-bold text-[#0B3D91]">{m.id}</td>
                    <td className="py-2 pr-3 font-semibold text-slate-900">{m.name}</td>
                    <td className="py-2 pr-3 text-slate-600 font-mono text-[11px]">{m.formula}</td>
                    <td className="py-2 text-slate-700">{m.owner}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
