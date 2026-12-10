import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Database,
  MinusCircle,
} from 'lucide-react';

export type CommandStatus = 'CRITICAL' | 'WARNING' | 'NORMAL' | 'COMPLETED' | 'UNAVAILABLE';

export const StatusBadge: React.FC<{ status: string; compact?: boolean }> = ({ status, compact }) => {
  const s = (status || 'UNAVAILABLE').toUpperCase();
  if (s === 'CRITICAL' || s === 'OVERDUE' || s === 'FAILED') {
    return (
      <span className={`inline-flex items-center gap-1 rounded-full font-bold bg-red-100 text-[#B91C1C] border border-red-200 ${compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-[11px]'}`}>
        <AlertCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
        Critical
      </span>
    );
  }
  if (s === 'WARNING' || s === 'PENDING_INPUT' || s === 'DELAYED') {
    return (
      <span className={`inline-flex items-center gap-1 rounded-full font-bold bg-amber-100 text-[#92400E] border border-amber-300 ${compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-[11px]'}`}>
        <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
        Warning
      </span>
    );
  }
  if (s === 'NORMAL' || s === 'ON_TRACK' || s === 'COMPLETED' || s === 'HEALTHY' || s === 'READY') {
    return (
      <span className={`inline-flex items-center gap-1 rounded-full font-bold bg-emerald-100 text-[#166534] border border-emerald-200 ${compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-[11px]'}`}>
        <CheckCircle2 className="w-3 h-3 shrink-0" aria-hidden="true" />
        {s === 'COMPLETED' ? 'Completed' : 'On Track'}
      </span>
    );
  }
  return (
    <span className={`inline-flex items-center gap-1 rounded-full font-bold bg-slate-100 text-[#475569] border border-slate-300 ${compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-[11px]'}`}>
      <MinusCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
      No Data
    </span>
  );
};

export const StatusMetric: React.FC<{
  label: string;
  value: number | string;
  status?: string;
  to?: string;
}> = ({ label, value, status = 'NORMAL', to }) => {
  const s = status.toUpperCase();
  const accent =
    s === 'CRITICAL'
      ? 'border-red-200 bg-red-50/60 text-[#B91C1C]'
      : s === 'WARNING'
      ? 'border-amber-300 bg-amber-50/60 text-[#92400E]'
      : s === 'UNAVAILABLE'
      ? 'border-slate-200 bg-slate-50 text-[#475569]'
      : 'border-slate-200 bg-white text-slate-900';

  const inner = (
    <div className={`rounded-xl border p-3.5 transition ${accent} ${to ? 'hover:border-[#0B3D91]' : ''}`}>
      <div className="text-[11px] font-semibold text-slate-600 truncate">{label}</div>
      <div className="text-2xl font-bold mt-1 tabular-nums leading-none">{value}</div>
    </div>
  );
  return to ? <Link to={to} className="block">{inner}</Link> : inner;
};

export const SourceFreshnessLabel: React.FC<{
  reportingPeriod?: string;
  lastUpdated?: string;
  dataSource?: string;
  isDemo?: boolean;
}> = ({ reportingPeriod, lastUpdated, dataSource, isDemo }) => (
  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5">
    {isDemo && (
      <span className="px-2 py-0.5 rounded bg-amber-100 text-[#92400E] border border-amber-300 font-bold uppercase tracking-wide text-[10px]">
        Synthetic Demo Data
      </span>
    )}
    {reportingPeriod && (
      <span className="inline-flex items-center gap-1">
        <Clock className="w-3 h-3 text-slate-500" /> {reportingPeriod}
      </span>
    )}
    {dataSource && (
      <span className="inline-flex items-center gap-1">
        <Database className="w-3 h-3 text-slate-500" /> {dataSource}
      </span>
    )}
    {lastUpdated && (
      <span className="font-mono text-[10px] text-slate-500">
        Updated {lastUpdated.slice(0, 16).replace('T', ' ')} UTC
      </span>
    )}
  </div>
);

export const DataCoverageIndicator: React.FC<{
  connected: number;
  unavailable: number;
}> = ({ connected, unavailable }) => (
  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg px-2.5 py-1 tabular-nums">
    <span className="w-2 h-2 rounded-full bg-emerald-600" aria-hidden="true" />
    {connected} Connected
    <span className="text-slate-300">·</span>
    <span className="w-2 h-2 rounded-full bg-slate-400" aria-hidden="true" />
    {unavailable} Unavailable
  </span>
);

export interface CategorySummary {
  slug: string;
  title: string;
  owner: string;
  has_data: boolean;
  total: number | null;
  critical: number | null;
  warning: number | null;
  on_track: number | null;
  completed: number | null;
  pending_decisions: number | null;
  status: string;
  unavailable_reason?: string | null;
}

export const CategorySummaryCard: React.FC<{ category: CategorySummary }> = ({ category }) => {
  const { slug, title, owner, has_data, total, critical, warning, on_track, completed, status } = category;

  return (
    <div
      className={`rounded-xl border p-4 flex flex-col justify-between gap-3 transition ${
        !has_data
          ? 'bg-slate-50/70 border-slate-200'
          : status === 'CRITICAL'
          ? 'bg-white border-red-200 hover:border-[#0B3D91]'
          : status === 'WARNING'
          ? 'bg-white border-amber-200 hover:border-[#0B3D91]'
          : 'bg-white border-slate-200 hover:border-[#0B3D91]'
      }`}
    >
      <div className="space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-bold text-sm text-slate-900 leading-snug">{title}</h3>
          <StatusBadge status={status} compact />
        </div>

        {has_data ? (
          <div className="grid grid-cols-5 gap-1.5 text-center tabular-nums">
            <div className="rounded-lg bg-slate-50 border border-slate-200 py-1.5 px-1">
              <div className="text-[10px] text-slate-500 font-medium">Total</div>
              <div className="text-base font-bold text-slate-900">{total}</div>
            </div>
            <div className="rounded-lg bg-red-50/70 border border-red-100 py-1.5 px-1">
              <div className="text-[10px] text-[#B91C1C] font-medium">Crit</div>
              <div className="text-base font-bold text-[#B91C1C]">{critical}</div>
            </div>
            <div className="rounded-lg bg-amber-50/70 border border-amber-200 py-1.5 px-1">
              <div className="text-[10px] text-[#92400E] font-medium">Warn</div>
              <div className="text-base font-bold text-[#92400E]">{warning}</div>
            </div>
            <div className="rounded-lg bg-emerald-50/60 border border-emerald-100 py-1.5 px-1">
              <div className="text-[10px] text-[#166534] font-medium">Track</div>
              <div className="text-base font-bold text-[#166534]">{on_track}</div>
            </div>
            <div className="rounded-lg bg-slate-50 border border-slate-200 py-1.5 px-1">
              <div className="text-[10px] text-slate-600 font-medium">Done</div>
              <div className="text-base font-bold text-slate-800">{completed}</div>
            </div>
          </div>
        ) : (
          <div className="rounded-lg bg-slate-100 border border-slate-200 py-3 px-3 text-center text-xs font-semibold text-[#475569]">
            No data available
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
        <span className="text-[11px] text-slate-500 truncate" title={owner}>
          {owner}
        </span>
        <Link
          to={`/official/category/${slug}`}
          className="inline-flex items-center gap-1 font-semibold text-[#0B3D91] hover:underline shrink-0"
        >
          {has_data ? 'View cases' : 'Source status'}
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
};

export interface AttentionRow {
  id: string;
  code: string;
  entity_type: string;
  title: string;
  category_slug: string;
  category_label: string;
  severity: string;
  department: string;
  district: string;
  owner: string;
  due_or_age: string;
  next_action: string;
  drill_route: string;
}

export const AttentionQueue: React.FC<{
  items: AttentionRow[];
  emptyMessage?: string;
}> = ({ items, emptyMessage = 'No critical or warning items in current scope.' }) => {
  if (!items.length) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-5 text-center text-xs text-slate-500">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
              <th className="py-2.5 px-3">Issue</th>
              <th className="py-2.5 px-3">Category</th>
              <th className="py-2.5 px-3">Severity</th>
              <th className="py-2.5 px-3">Department / Owner</th>
              <th className="py-2.5 px-3">Status / Due</th>
              <th className="py-2.5 px-3 text-right">Next Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((item) => (
              <tr key={`${item.entity_type}-${item.id}`} className="hover:bg-slate-50/70">
                <td className="py-2.5 px-3 max-w-xs">
                  <div className="font-mono text-[10px] text-slate-500">{item.code} · {item.district}</div>
                  <div className="font-semibold text-slate-900 line-clamp-1">{item.title}</div>
                </td>
                <td className="py-2.5 px-3 whitespace-nowrap text-slate-700">
                  <Link to={`/official/category/${item.category_slug}`} className="hover:text-[#0B3D91] hover:underline">
                    {item.category_label}
                  </Link>
                </td>
                <td className="py-2.5 px-3 whitespace-nowrap">
                  <StatusBadge status={item.severity} compact />
                </td>
                <td className="py-2.5 px-3 max-w-[200px]">
                  <div className="text-slate-900 font-medium truncate">{item.department}</div>
                  <div className="text-[11px] text-slate-500 truncate">{item.owner}</div>
                </td>
                <td className="py-2.5 px-3 whitespace-nowrap text-slate-700 tabular-nums">
                  {item.due_or_age}
                </td>
                <td className="py-2.5 px-3 whitespace-nowrap text-right">
                  <Link
                    to={item.drill_route}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0B3D91] hover:bg-blue-900 text-white font-semibold"
                  >
                    {item.next_action} <ArrowRight className="w-3 h-3" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const CompactDataTable: React.FC<{
  headers: string[];
  rows: React.ReactNode[][];
  emptyText?: string;
}> = ({ headers, rows, emptyText = 'No records available.' }) => (
  <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
    <div className="overflow-x-auto">
      <table className="w-full text-xs text-left border-collapse">
        <thead>
          <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
            {headers.map((h) => (
              <th key={h} className="py-2.5 px-3 whitespace-nowrap">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.length === 0 ? (
            <tr>
              <td colSpan={headers.length} className="py-5 px-3 text-center text-slate-500">
                {emptyText}
              </td>
            </tr>
          ) : (
            rows.map((cells, idx) => (
              <tr key={idx} className="hover:bg-slate-50/70">
                {cells.map((cell, ci) => (
                  <td key={ci} className="py-2.5 px-3 align-middle">
                    {cell}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  </div>
);
