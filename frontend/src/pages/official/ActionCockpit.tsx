import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Layers,
  MapPin,
  ShieldAlert,
} from 'lucide-react';
import { api } from '../../services/api/client';
import { useAuthStore } from '../../store/useAppStore';
import { ScopeBanner } from '../../components/common/RoleGuardsAndBanners';

export const ActionCockpit: React.FC = () => {
  const { user } = useAuthStore();
  const [preset, setPreset] = useState('all_critical');
  const [districtId, setDistrictId] = useState('');
  const [departmentId, setDepartmentId] = useState('');

  const { data: districts = [] } = useQuery({ queryKey: ['districts'], queryFn: api.getDistricts });
  const { data: departments = [] } = useQuery({ queryKey: ['departments'], queryFn: api.getDepartments });
  const { data: cockpit, isLoading } = useQuery({
    queryKey: ['cockpit-queue', preset, districtId, departmentId, user?.role],
    queryFn: () => api.getAttentionQueue({ preset, district_id: districtId, department_id: departmentId }),
    enabled: Boolean(user?.is_official),
  });
  const { data: districtGaps } = useQuery({
    queryKey: ['district-gaps', user?.role],
    queryFn: api.getDistrictGaps,
    enabled: Boolean(user?.is_official),
  });

  if (!user?.is_official) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center space-y-2">
        <ShieldAlert className="w-8 h-8 text-amber-600 mx-auto" />
        <h2 className="font-bold text-slate-900">Official Action Cockpit Restricted</h2>
        <p className="text-xs text-slate-600">
          Use the top-right <strong>Demo Role Switcher</strong> to switch to CMO / Collector / Nodal Officer.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <ScopeBanner />
      {/* Header + Anti-Dashboard Readiness Banner */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800 bg-amber-100 border border-amber-300 px-2.5 py-0.5 rounded-full">
            Anti-Dashboard Action Cockpit · {user.role}
          </span>
          <h1 className="text-xl font-bold text-slate-900 mt-1">
            Immediate Attention &amp; Governance Gap Queue
          </h1>
          <p className="text-xs text-slate-600">
            Deterministic 0–100 priority ranking · Zero vanity charts · Every finding opens a 5-Question Investigation Dossier.
          </p>
        </div>

        {/* Readiness Pills (Adopted from vetri-tvk-legal-agent) */}
        {cockpit && (
          <div className="flex flex-wrap gap-2 text-xs">
            <div className="px-3 py-1.5 rounded-xl bg-red-50 border border-red-200 text-red-900 font-bold inline-flex items-center gap-1.5 tabular-nums">
              <Clock className="w-3.5 h-3.5" /> {cockpit.readiness_summary.overdue} OVERDUE
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 font-bold inline-flex items-center gap-1.5 tabular-nums">
              <AlertTriangle className="w-3.5 h-3.5" /> {cockpit.readiness_summary.pending_input} PENDING INPUT
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 font-bold inline-flex items-center gap-1.5 tabular-nums">
              <CheckCircle2 className="w-3.5 h-3.5" /> {cockpit.readiness_summary.ready} READY
            </div>
          </div>
        )}
      </div>

      {/* What Changed in Last 24 Hours Strip */}
      {cockpit?.changed_24h && (
        <div className="bg-slate-900 text-white rounded-xl p-3 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-bold text-amber-300 uppercase tracking-wider text-[11px] mr-1">
            Changed in 24h:
          </span>
          {cockpit.changed_24h.map((c: any) => (
            <button
              key={c.key}
              type="button"
              onClick={() => setPreset(c.key)}
              className={`px-2.5 py-1 rounded-lg font-semibold transition ${
                c.severity === 'critical'
                  ? 'bg-red-600 hover:bg-red-500 text-white'
                  : c.severity === 'amber'
                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                  : 'bg-slate-700 hover:bg-slate-600 text-slate-100'
              }`}
            >
              {c.label_en}
            </button>
          ))}
        </div>
      )}

      {/* 8 One-Click Executive Gap Presets + Cascading Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-3.5 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {(cockpit?.presets || []).map((p: any) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPreset(p.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                preset === p.id
                  ? 'bg-[#0B3D91] text-white border-[#0B3D91]'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-[#0B3D91]'
              }`}
            >
              {p.label_en}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <select
            value={districtId}
            onChange={(e) => setDistrictId(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white"
          >
            <option value="">All Districts (Role Scoped)</option>
            {districts.map((d: any) => (
              <option key={d.id} value={d.id}>{d.name_en}</option>
            ))}
          </select>
          <select
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white"
          >
            <option value="">All Departments (Role Scoped)</option>
            {departments.map((d: any) => (
              <option key={d.id} value={d.id}>{d.name_en}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Ranked Gap & Priority Briefing Queue */}
      <div className="space-y-3">
        {isLoading ? (
          <div className="text-sm text-slate-500">Computing deterministic priority scores…</div>
        ) : (cockpit?.items || []).length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-6 text-center text-xs text-slate-500">
            No open findings for this preset/filter.
          </div>
        ) : (
          cockpit.items.map((item: any) => {
            const canOpenDossier = ['DEMAND', 'PROJECT', 'CLUSTER'].includes(item.entity_type);
            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 hover:border-[#0B3D91] transition space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-900 text-amber-300 font-bold tabular-nums">
                      Score {Math.round(item.priority_score)}/100
                    </span>
                    <span className="px-2 py-0.5 rounded bg-blue-50 text-[#0B3D91] font-bold">
                      {item.gap_type.replaceAll('_', ' ')}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded font-bold ${
                        item.readiness === 'OVERDUE'
                          ? 'bg-red-100 text-red-900'
                          : item.readiness === 'PENDING_INPUT'
                          ? 'bg-amber-100 text-amber-950'
                          : 'bg-emerald-100 text-emerald-900'
                      }`}
                    >
                      {item.readiness}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500 font-mono">
                    {item.entity_type} · {item.entity_id} · Conf {Math.round((item.confidence_score || 0.92) * 100)}%
                  </span>
                </div>

                <div className="text-sm font-bold text-slate-900">{item.why_important}</div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                    <strong className="text-slate-700">Impact:</strong> {item.potential_impact}
                  </div>
                  <div className="p-2.5 rounded-lg bg-blue-50/70 border border-blue-200">
                    <strong className="text-[#0B3D91]">Required Action:</strong> {item.required_action}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <span className="text-[11px] text-slate-500 inline-flex items-center gap-1">
                    <Layers className="w-3.5 h-3.5" /> Neutral Audit Language Enforced · HITL Confirmation Required
                  </span>
                  {canOpenDossier ? (
                    <Link
                      to={`/official/dossier/${item.entity_type}/${item.entity_id}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0B3D91] hover:bg-blue-900 text-white text-xs font-semibold"
                    >
                      Open 5-Q Investigation Dossier <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  ) : (
                    <Link
                      to="/official/cms"
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-800 text-white text-xs font-semibold"
                    >
                      Remediate in DPMU Hygiene Queue <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Zero-PII Tamil Nadu District Gap Concentration Grid */}
      {districtGaps && (
        <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-slate-900 text-sm inline-flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#0B3D91]" />
              Tamil Nadu District Gap Matrix (Click District to Filter Queue)
            </h2>
            <span className="text-[11px] text-slate-500">{districtGaps.privacy_note}</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
            {districtGaps.districts.map((d: any) => (
              <button
                key={d.district_id}
                type="button"
                onClick={() => setDistrictId(districtId === d.district_id ? '' : d.district_id)}
                className={`p-2.5 rounded-xl border text-left transition text-xs ${
                  districtId === d.district_id
                    ? 'ring-2 ring-[#0B3D91]'
                    : ''
                } ${
                  d.risk_level === 'HIGH'
                    ? 'bg-red-50 border-red-200 text-red-950'
                    : d.risk_level === 'MEDIUM'
                    ? 'bg-amber-50 border-amber-200 text-amber-950'
                    : 'bg-slate-50 border-slate-200 text-slate-800'
                }`}
              >
                <div className="font-bold truncate">{d.name_en}</div>
                <div className="text-[11px] mt-0.5 tabular-nums">
                  Gaps: <strong>{d.raw_open_gaps}</strong> · SLA: <strong>{d.sla_breached}</strong>
                </div>
                <div className="text-[10px] opacity-75">Demands: {d.demand_count_display}</div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
