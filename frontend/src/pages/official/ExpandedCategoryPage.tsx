import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Database, ShieldAlert } from 'lucide-react';
import { api } from '../../services/api/client';
import { useAuthStore } from '../../store/useAppStore';
import { ScopeBanner } from '../../components/common/RoleGuardsAndBanners';
import {
  CompactDataTable,
  SourceFreshnessLabel,
  StatusBadge,
  StatusMetric,
} from '../../components/command/CommandPrimitives';

export const ExpandedCategoryPage: React.FC = () => {
  const { slug = '' } = useParams<{ slug: string }>();
  const { user } = useAuthStore();
  const [sevFilter, setSevFilter] = useState('ALL');
  const [searchQ, setSearchQ] = useState('');

  const { data, isLoading, error } = useQuery({
    queryKey: ['category-detail', slug, user?.role],
    queryFn: () => api.getCategoryDetail(slug),
    enabled: Boolean(user?.is_official && slug),
  });

  if (!user?.is_official) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-6 text-center text-xs text-slate-600">
        <ShieldAlert className="w-7 h-7 text-[#92400E] mx-auto mb-2" />
        Official role required to view category records.
      </div>
    );
  }

  if (isLoading) {
    return <div className="text-xs text-slate-500">Loading category records…</div>;
  }

  if (error || !data) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-3 text-xs">
        <div className="font-bold text-[#B91C1C]">Category not available in your authorized scope.</div>
        <Link to="/official/cockpit" className="inline-flex items-center gap-1 font-semibold text-[#0B3D91] hover:underline">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Command Centre
        </Link>
      </div>
    );
  }

  const cat = data.category;
  const records = (data.records || []).filter((r: any) => {
    if (sevFilter !== 'ALL' && r.severity !== sevFilter) return false;
    if (searchQ.trim()) {
      const q = searchQ.toLowerCase();
      return (
        (r.title || '').toLowerCase().includes(q) ||
        (r.code || '').toLowerCase().includes(q) ||
        (r.district || '').toLowerCase().includes(q) ||
        (r.department || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-5">
      <ScopeBanner />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-1">
          <Link
            to="/official/cockpit"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B3D91] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Command Centre
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg sm:text-xl font-bold text-slate-900">{cat.title}</h1>
            <StatusBadge status={cat.status} />
          </div>
          <div className="text-xs text-slate-600">Owner: <strong>{cat.owner}</strong></div>
        </div>
      </div>

      <SourceFreshnessLabel
        reportingPeriod={data.reporting_period}
        lastUpdated={data.last_updated}
        dataSource={cat.data_source}
        isDemo={data.is_demo}
      />

      {!cat.has_data ? (
        <section className="bg-white rounded-xl border border-slate-200 p-6 space-y-2.5 text-xs">
          <div className="inline-flex items-center gap-1.5 font-bold text-slate-900 text-sm">
            <Database className="w-4 h-4 text-slate-500" />
            Data Source Unavailable
          </div>
          <p className="text-slate-700">{cat.unavailable_reason || 'No operational data source connected for this category.'}</p>
          <div className="text-slate-500">
            Status is explicitly marked <strong>No Data</strong> rather than zero or normal to preserve data integrity.
          </div>
        </section>
      ) : (
        <>
          {/* Category Reconciled Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            <StatusMetric label="Total" value={cat.total} />
            <StatusMetric label="Critical" value={cat.critical} status={cat.critical ? 'CRITICAL' : 'NORMAL'} />
            <StatusMetric label="Warning" value={cat.warning} status={cat.warning ? 'WARNING' : 'NORMAL'} />
            <StatusMetric label="On Track" value={cat.on_track} />
            <StatusMetric label="Completed" value={cat.completed} />
            <StatusMetric label="Pending Decisions" value={cat.pending_decisions} status={cat.pending_decisions ? 'WARNING' : 'NORMAL'} />
          </div>

          {/* Department & District Breakdown */}
          {(data.department_breakdown?.length > 0 || data.district_breakdown?.length > 0) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="bg-white rounded-xl border border-slate-200 p-3.5 space-y-2">
                <div className="font-bold text-slate-900">Department Breakdown</div>
                <div className="flex flex-wrap gap-1.5">
                  {data.department_breakdown.map((d: any) => (
                    <span key={d.name} className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 tabular-nums">
                      {d.name}: <strong>{d.count}</strong>
                    </span>
                  ))}
                </div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-3.5 space-y-2">
                <div className="font-bold text-slate-900">District Breakdown</div>
                <div className="flex flex-wrap gap-1.5">
                  {data.district_breakdown.map((d: any) => (
                    <span key={d.name} className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 tabular-nums">
                      {d.name}: <strong>{d.count}</strong>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Filters */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5 text-xs">
              {['ALL', 'CRITICAL', 'WARNING', 'ON_TRACK', 'COMPLETED'].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSevFilter(s)}
                  className={`px-2.5 py-1 rounded-lg font-semibold border ${
                    sevFilter === s
                      ? 'bg-[#0B3D91] text-white border-[#0B3D91]'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-[#0B3D91]'
                  }`}
                >
                  {s.replace('_', ' ')}
                </button>
              ))}
            </div>
            <input
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              placeholder="Filter records by ID, title, district..."
              className="border border-slate-300 rounded-lg px-3 py-1.5 text-xs bg-white w-full sm:w-64"
            />
          </div>

          {/* Scoped Detailed Records Table */}
          <CompactDataTable
            headers={['Record / Title', 'District', 'Department / Owner', 'Status / Metric', 'Severity', 'Action']}
            rows={records.map((r: any) => [
              <div key="t" className="max-w-sm">
                <div className="font-mono text-[10px] text-slate-500">{r.code} · {r.entity_type}</div>
                <div className="font-semibold text-slate-900 line-clamp-1">{r.title}</div>
              </div>,
              <span key="d" className="text-slate-700 whitespace-nowrap">{r.district}</span>,
              <div key="o" className="max-w-[200px]">
                <div className="font-medium text-slate-900 truncate">{r.department}</div>
                <div className="text-[11px] text-slate-500 truncate">{r.owner}</div>
              </div>,
              <div key="m" className="text-slate-700 tabular-nums whitespace-nowrap">
                <div>{r.due_or_metric}</div>
                <div className="text-[10px] text-slate-500">{r.status}</div>
              </div>,
              <StatusBadge key="s" status={r.severity} compact />,
              <div key="a" className="flex items-center gap-1.5 whitespace-nowrap">
                <Link
                  to={r.drill_route}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0B3D91] text-white font-semibold"
                >
                  Inspect <ArrowRight className="w-3 h-3" />
                </Link>
                {r.public_route && (
                  <Link
                    to={r.public_route}
                    className="px-2 py-1 rounded-lg border border-slate-200 text-slate-700 font-semibold hover:border-[#0B3D91]"
                  >
                    Public
                  </Link>
                )}
              </div>,
            ])}
            emptyText="No records match the current filter."
          />

          <div className="text-[11px] text-slate-500">
            <strong>Counting Rule:</strong> {data.counting_rule}
          </div>
        </>
      )}
    </div>
  );
};
