import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, LayoutGrid, MapPin, ShieldAlert, Table2 } from 'lucide-react';
import { api } from '../../services/api/client';
import { useAuthStore } from '../../store/useAppStore';
import { ScopeBanner } from '../../components/common/RoleGuardsAndBanners';
import {
  AttentionQueue,
  CategorySummaryCard,
  CompactDataTable,
  DataCoverageIndicator,
  SourceFreshnessLabel,
  StatusBadge,
  StatusMetric,
} from '../../components/command/CommandPrimitives';

const ROLE_TITLES: Record<string, string> = {
  EXECUTIVE_VIEWER: 'Tamil Nadu Statewide Command Centre',
  SUPER_ADMIN: 'Tamil Nadu Statewide Command Centre (TNeGA)',
  DISTRICT_COLLECTOR: 'District Administrative Command Centre',
  NODAL_OFFICER: 'Nodal Officer Operations Queue',
  DEPT_ADMIN_DPMU: 'DPMU Data & Content Operations',
  CONTENT_ADMIN: 'Content Operations (Draft Mode)',
  AI_MODERATOR: 'Moderation & Appeals Command View',
  LA_SECRETARIAT: 'Legislative Assembly Secretariat View',
};

export const ActionCockpit: React.FC = () => {
  const { user } = useAuthStore();
  const [catView, setCatView] = useState<'cards' | 'table'>('cards');
  const [showUnavailable, setShowUnavailable] = useState(true);
  const [sevFilter, setSevFilter] = useState<'ALL' | 'CRITICAL' | 'WARNING'>('ALL');
  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [gapPreset, setGapPreset] = useState<string>('');

  const { data: summary, isLoading } = useQuery({
    queryKey: ['command-summary', user?.role],
    queryFn: api.getCommandSummary,
    enabled: Boolean(user?.is_official),
  });

  const { data: districtGaps } = useQuery({
    queryKey: ['district-gaps', user?.role],
    queryFn: api.getDistrictGaps,
    enabled: Boolean(user?.is_official),
  });

  const { data: gapQueue } = useQuery({
    queryKey: ['cockpit-queue', gapPreset, selectedDistrict, user?.role],
    queryFn: () => api.getAttentionQueue({ preset: gapPreset || 'all_critical', district_id: selectedDistrict }),
    enabled: Boolean(user?.is_official && gapPreset),
  });

  if (!user?.is_official) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-6 text-center space-y-2">
        <ShieldAlert className="w-7 h-7 text-[#92400E] mx-auto" />
        <h2 className="font-bold text-slate-900 text-sm">Official Command Centre Restricted</h2>
        <p className="text-xs text-slate-600">Select an official role from the top-right Role Switcher.</p>
      </div>
    );
  }

  const allCategories = summary?.categories || [];
  const visibleCategories = showUnavailable
    ? allCategories
    : allCategories.filter((c: any) => c.has_data);

  const filteredAttention = (summary?.immediate_attention || []).filter((item: any) => {
    if (sevFilter !== 'ALL' && item.severity !== sevFilter) return false;
    if (selectedDistrict) {
      const distName = districtGaps?.districts?.find((d: any) => d.district_id === selectedDistrict)?.name_en;
      if (distName && item.district !== distName) return false;
    }
    return true;
  });

  return (
    <div className="space-y-5">
      <ScopeBanner />

      {/* Header + Data Coverage + Freshness */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-lg sm:text-xl font-bold text-slate-900">
          {ROLE_TITLES[user.role] || 'Administrative Command Centre'}
        </h1>
        {summary?.statewide_status && (
          <DataCoverageIndicator
            connected={summary.statewide_status.categories_connected}
            unavailable={summary.statewide_status.categories_unavailable}
          />
        )}
      </div>

      {summary && (
        <SourceFreshnessLabel
          reportingPeriod={summary.reporting_period}
          lastUpdated={summary.last_updated}
          dataSource={summary.data_source}
          isDemo={summary.is_demo}
        />
      )}

      {/* A. Statewide / Role Status Summary Strip */}
      {isLoading ? (
        <div className="text-xs text-slate-500">Loading reconciled status metrics…</div>
      ) : (
        summary?.role_metrics && (
          <section aria-label="Status summary">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {summary.role_metrics.map((m: any) => (
                <StatusMetric key={m.label} label={m.label} value={m.value} status={m.status} />
              ))}
            </div>
          </section>
        )
      )}

      {/* B. Category-Wise Administrative Overview */}
      {visibleCategories.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900">Category-Wise Overview</h2>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {summary?.statewide_status?.categories_unavailable > 0 && (
                <button
                  type="button"
                  onClick={() => setShowUnavailable((v) => !v)}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-slate-700 font-semibold hover:border-[#0B3D91]"
                >
                  {showUnavailable ? 'Hide Unavailable' : `Show Unavailable (${summary.statewide_status.categories_unavailable})`}
                </button>
              )}
              <div className="inline-flex rounded-lg border border-slate-200 bg-white overflow-hidden">
                <button
                  type="button"
                  onClick={() => setCatView('cards')}
                  className={`px-2.5 py-1 inline-flex items-center gap-1 font-semibold ${catView === 'cards' ? 'bg-[#0B3D91] text-white' : 'text-slate-600'}`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" /> Cards
                </button>
                <button
                  type="button"
                  onClick={() => setCatView('table')}
                  className={`px-2.5 py-1 inline-flex items-center gap-1 font-semibold ${catView === 'table' ? 'bg-[#0B3D91] text-white' : 'text-slate-600'}`}
                >
                  <Table2 className="w-3.5 h-3.5" /> Table
                </button>
              </div>
            </div>
          </div>

          {catView === 'cards' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {visibleCategories.map((cat: any) => (
                <CategorySummaryCard key={cat.slug} category={cat} />
              ))}
            </div>
          ) : (
            <CompactDataTable
              headers={['Category', 'Total', 'Critical', 'Warning', 'On Track', 'Completed', 'Status', 'Action']}
              rows={visibleCategories.map((c: any) => [
                <div key="t">
                  <div className="font-semibold text-slate-900">{c.title}</div>
                  <div className="text-[11px] text-slate-500">{c.owner}</div>
                </div>,
                <span key="tot" className="font-bold tabular-nums">{c.has_data ? c.total : '—'}</span>,
                <span key="c" className="font-bold text-[#B91C1C] tabular-nums">{c.has_data ? c.critical : '—'}</span>,
                <span key="w" className="font-bold text-[#92400E] tabular-nums">{c.has_data ? c.warning : '—'}</span>,
                <span key="o" className="font-semibold text-[#166534] tabular-nums">{c.has_data ? c.on_track : '—'}</span>,
                <span key="d" className="tabular-nums">{c.has_data ? c.completed : '—'}</span>,
                <StatusBadge key="s" status={c.status} compact />,
                <Link key="a" to={`/official/category/${c.slug}`} className="font-semibold text-[#0B3D91] hover:underline inline-flex items-center gap-1">
                  {c.has_data ? 'View' : 'Source'} <ArrowRight className="w-3 h-3" />
                </Link>,
              ])}
            />
          )}
        </section>
      )}

      {/* C. Immediate Attention Queue */}
      <section className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-slate-900">Immediate Attention ({filteredAttention.length})</h2>
            {selectedDistrict && (
              <button
                type="button"
                onClick={() => setSelectedDistrict('')}
                className="text-[11px] px-2 py-0.5 rounded bg-blue-50 text-[#0B3D91] font-semibold"
              >
                Clear district filter ×
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {(['ALL', 'CRITICAL', 'WARNING'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => { setGapPreset(''); setSevFilter(s); }}
                className={`px-2.5 py-1 rounded-lg font-semibold border ${
                  !gapPreset && sevFilter === s
                    ? 'bg-[#0B3D91] text-white border-[#0B3D91]'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-[#0B3D91]'
                }`}
              >
                {s === 'ALL' ? 'All Open' : s === 'CRITICAL' ? 'Critical' : 'Warning'}
              </button>
            ))}
            {[
              { id: 'budget_vs_rating', label: 'Budget Lag' },
              { id: 'sla_breached', label: 'SLA Breached' },
              { id: 'near_10k_5l', label: '10K / 5L Petitions' },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setGapPreset(gapPreset === p.id ? '' : p.id)}
                className={`px-2.5 py-1 rounded-lg font-semibold border ${
                  gapPreset === p.id
                    ? 'bg-slate-900 text-amber-300 border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-[#0B3D91]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {gapPreset && gapQueue ? (
          <CompactDataTable
            headers={['Gap Type', 'Entity', 'Score', 'Status', 'Action']}
            rows={(gapQueue.items || []).map((item: any) => [
              <span key="g" className="font-semibold text-[#0B3D91]">{item.gap_type.replaceAll('_', ' ')}</span>,
              <div key="e" className="max-w-sm">
                <div className="font-mono text-[10px] text-slate-500">{item.entity_type} · {item.entity_id}</div>
                <div className="font-semibold text-slate-900 line-clamp-1">{item.why_important}</div>
              </div>,
              <span key="sc" className="font-bold tabular-nums">{Math.round(item.priority_score)}/100</span>,
              <StatusBadge key="st" status={item.readiness} compact />,
              ['DEMAND', 'PROJECT', 'CLUSTER'].includes(item.entity_type) ? (
                <Link key="act" to={`/official/dossier/${item.entity_type}/${item.entity_id}`} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0B3D91] text-white font-semibold">
                  Open Dossier <ArrowRight className="w-3 h-3" />
                </Link>
              ) : (
                <Link key="act" to="/official/cms" className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 text-white font-semibold">
                  Open Hygiene <ArrowRight className="w-3 h-3" />
                </Link>
              ),
            ])}
            emptyText="No findings for this preset."
          />
        ) : (
          <AttentionQueue items={filteredAttention} />
        )}
      </section>

      {/* D. District Concentration Grid (Zero PII) */}
      {districtGaps && (
        <section className="bg-white rounded-xl border border-slate-200 p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-slate-900 text-sm inline-flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#0B3D91]" />
              District Concentration ({districtGaps.districts.length})
            </h2>
            <span className="text-[11px] text-slate-500">{districtGaps.privacy_note}</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
            {districtGaps.districts.map((d: any) => (
              <button
                key={d.district_id}
                type="button"
                onClick={() => setSelectedDistrict(selectedDistrict === d.district_id ? '' : d.district_id)}
                className={`p-2 rounded-lg border text-left transition text-xs ${
                  selectedDistrict === d.district_id ? 'ring-2 ring-[#0B3D91]' : ''
                } ${
                  d.risk_level === 'HIGH'
                    ? 'bg-red-50 border-red-200 text-[#B91C1C]'
                    : d.risk_level === 'MEDIUM'
                    ? 'bg-amber-50 border-amber-200 text-[#92400E]'
                    : 'bg-slate-50 border-slate-200 text-slate-800'
                }`}
              >
                <div className="font-bold truncate">{d.name_en}</div>
                <div className="text-[11px] tabular-nums">
                  Gaps <strong>{d.raw_open_gaps}</strong> · SLA <strong>{d.sla_breached}</strong>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
