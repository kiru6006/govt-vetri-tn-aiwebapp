import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, BarChart3, Download, Info, ShieldAlert } from 'lucide-react';
import { api } from '../../services/api/client';
import { useAuthStore, useToastStore } from '../../store/useAppStore';
import { ScopeBanner } from '../../components/common/RoleGuardsAndBanners';
import {
  CompactDataTable,
  DataCoverageIndicator,
  SourceFreshnessLabel,
  StatusBadge,
  StatusMetric,
} from '../../components/command/CommandPrimitives';

export const ExecutiveAnalyticsPage: React.FC = () => {
  const { user } = useAuthStore();
  const { push } = useToastStore();

  const { data } = useQuery({
    queryKey: ['exec-analytics', user?.role],
    queryFn: api.getExecutiveAnalytics,
    enabled: Boolean(user?.is_official),
  });

  const { data: summary } = useQuery({
    queryKey: ['command-summary', user?.role],
    queryFn: api.getCommandSummary,
    enabled: Boolean(user?.is_official),
  });

  if (!user?.is_official) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-6 text-center text-xs text-slate-600">
        <ShieldAlert className="w-7 h-7 text-[#92400E] mx-auto mb-2" />
        Select an official role to access Executive Analytics.
      </div>
    );
  }

  const handleExportCsv = () => {
    window.open('/api/v1/analytics/export?scope=demands', '_blank');
    push('Audited CSV export triggered (EXPORT_EXECUTED logged).', 'success');
  };

  return (
    <div className="space-y-5">
      <ScopeBanner />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-lg sm:text-xl font-bold text-slate-900 inline-flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#0B3D91]" />
            Executive Overview &amp; Metric Reconciliation
          </h1>
          {summary?.statewide_status && (
            <DataCoverageIndicator
              connected={summary.statewide_status.categories_connected}
              unavailable={summary.statewide_status.categories_unavailable}
            />
          )}
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B3D91] text-white text-xs font-semibold min-h-[38px]"
        >
          <Download className="w-3.5 h-3.5" /> Audited CSV Export
        </button>
      </div>

      {summary && (
        <SourceFreshnessLabel
          reportingPeriod={summary.reporting_period}
          lastUpdated={summary.last_updated}
          dataSource={summary.data_source}
          isDemo={summary.is_demo}
        />
      )}

      {data?.sla_note && (
        <div className="px-3 py-2 rounded-lg bg-amber-50 border border-amber-300 text-[#92400E] text-xs font-semibold flex items-center gap-2">
          <Info className="w-4 h-4 shrink-0" />
          {data.sla_note}
        </div>
      )}

      {/* Reconciled Statewide Totals */}
      {summary?.statewide_status && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          <StatusMetric label="Total Tracked" value={summary.statewide_status.total} to="/official/cockpit" />
          <StatusMetric label="Critical" value={summary.statewide_status.critical} status={summary.statewide_status.critical ? 'CRITICAL' : 'NORMAL'} to="/official/cockpit" />
          <StatusMetric label="Warning" value={summary.statewide_status.warning} status={summary.statewide_status.warning ? 'WARNING' : 'NORMAL'} to="/official/cockpit" />
          <StatusMetric label="On Track" value={summary.statewide_status.on_track} />
          <StatusMetric label="Completed" value={summary.statewide_status.completed} />
          <StatusMetric label="Awaiting Decision" value={summary.statewide_status.awaiting_decision} status={summary.statewide_status.awaiting_decision ? 'WARNING' : 'NORMAL'} to="/official/cockpit" />
        </div>
      )}

      {/* Category Reconciliation Matrix */}
      {summary?.categories && (
        <section className="space-y-2">
          <h2 className="font-bold text-sm text-slate-900">Category Reconciliation Table</h2>
          <CompactDataTable
            headers={['Category', 'Total', 'Critical', 'Warning', 'On Track', 'Completed', 'Pending Dec.', 'Status', 'Drill-Down']}
            rows={summary.categories.map((c: any) => [
              <span key="n" className="font-semibold text-slate-900">{c.title}</span>,
              <span key="t" className="font-bold tabular-nums">{c.has_data ? c.total : '—'}</span>,
              <span key="cr" className="font-bold text-[#B91C1C] tabular-nums">{c.has_data ? c.critical : '—'}</span>,
              <span key="w" className="font-bold text-[#92400E] tabular-nums">{c.has_data ? c.warning : '—'}</span>,
              <span key="ot" className="text-[#166534] font-semibold tabular-nums">{c.has_data ? c.on_track : '—'}</span>,
              <span key="co" className="tabular-nums">{c.has_data ? c.completed : '—'}</span>,
              <span key="pd" className="tabular-nums">{c.has_data ? c.pending_decisions : '—'}</span>,
              <StatusBadge key="st" status={c.status} compact />,
              <Link key="d" to={`/official/category/${c.slug}`} className="font-semibold text-[#0B3D91] hover:underline inline-flex items-center gap-1">
                Open <ArrowRight className="w-3 h-3" />
              </Link>,
            ])}
          />
        </section>
      )}

      {/* Operational KPIs + Aggregate Sentiment */}
      {data && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <section className="bg-white rounded-xl border border-slate-200 p-4 space-y-2.5">
            <h2 className="font-bold text-sm text-slate-900">Operational Indicators</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <StatusMetric label="Active Demands" value={data.kpis.active_demands} to="/official/nodal" />
              <StatusMetric label="SLA Breached" value={data.kpis.sla_breached} status={data.kpis.sla_breached ? 'CRITICAL' : 'NORMAL'} to="/official/cockpit" />
              <StatusMetric label="10K Petitions" value={data.kpis.tier1_10k_petitions} to="/official/cockpit" />
              <StatusMetric label="5L Assembly" value={data.kpis.tier2_5l_petitions} to="/official/assembly" />
              <StatusMetric label="Published ATRs" value={data.kpis.published_atrs} to="/official/nodal" />
              <StatusMetric label="Critical Gaps" value={data.kpis.open_critical_gaps} status={data.kpis.open_critical_gaps ? 'CRITICAL' : 'NORMAL'} to="/official/cockpit" />
            </div>
          </section>

          <section className="bg-white rounded-xl border border-slate-200 p-4 space-y-2.5">
            <h2 className="font-bold text-sm text-slate-900">Aggregate Citizen Sentiment (Zero PII)</h2>
            <div className="grid grid-cols-3 gap-2 text-center text-xs tabular-nums">
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-[#166534]">
                <div className="text-[11px] font-semibold">Positive</div>
                <div className="text-xl font-bold mt-0.5">{data.sentiment_aggregate.positive}</div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-slate-700">
                <div className="text-[11px] font-semibold">Neutral</div>
                <div className="text-xl font-bold mt-0.5">{data.sentiment_aggregate.neutral}</div>
              </div>
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-[#B91C1C]">
                <div className="text-[11px] font-semibold">Negative</div>
                <div className="text-xl font-bold mt-0.5">{data.sentiment_aggregate.negative}</div>
              </div>
            </div>
            {summary?.counting_rule && (
              <div className="text-[11px] text-slate-500 pt-1">
                <strong>Counting Rule:</strong> {summary.counting_rule}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Canonical Metric Dictionary */}
      {data?.metrics_dictionary && (
        <section className="space-y-2">
          <h2 className="font-bold text-sm text-slate-900">Metric Definitions</h2>
          <CompactDataTable
            headers={['ID', 'Metric', 'Formula', 'Owner']}
            rows={data.metrics_dictionary.map((m: any) => [
              <span key="i" className="font-mono font-bold text-[#0B3D91]">{m.id}</span>,
              <span key="n" className="font-semibold text-slate-900">{m.name}</span>,
              <span key="f" className="font-mono text-[11px] text-slate-600">{m.formula}</span>,
              <span key="o" className="text-slate-700">{m.owner}</span>,
            ])}
          />
        </section>
      )}
    </div>
  );
};
