import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { BookOpen, Building2, ExternalLink, FileCheck2 } from 'lucide-react';
import { api } from '../../services/api/client';
import { useA11yStore } from '../../store/useAppStore';

export const DepartmentsKYG: React.FC = () => {
  const { lang } = useA11yStore();
  const [selectedSlug, setSelectedSlug] = useState<string>('maws');

  const { data: departments = [] } = useQuery({ queryKey: ['departments'], queryFn: api.getDepartments });
  const { data: microsite } = useQuery({
    queryKey: ['dept-microsite', selectedSlug],
    queryFn: () => api.getDepartmentMicrosite(selectedSlug),
    enabled: Boolean(selectedSlug),
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Departments &amp; Know Your Government (KYG) Consolidation</h1>
        <p className="text-xs text-slate-600">
          Uniform modernised template uniting Secretariat &amp; Line Departments, schemes, e-Services, and active G.O.s.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Department List */}
        <div className="space-y-2">
          {departments.map((d: any) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setSelectedSlug(d.slug)}
              className={`w-full text-left p-3.5 rounded-xl border transition ${
                selectedSlug === d.slug
                  ? 'bg-[#0B3D91] text-white border-[#0B3D91]'
                  : 'bg-white text-slate-800 border-slate-200 hover:border-[#0B3D91]'
              }`}
            >
              <div className="flex items-center justify-between text-[10px] uppercase tracking-wider opacity-80">
                <span>{d.dept_type}</span>
                <span>{d.projects_count} Projects · {d.services_count} Services</span>
              </div>
              <div className="font-bold text-sm mt-0.5">{lang === 'ta' ? d.name_ta : d.name_en}</div>
            </button>
          ))}
        </div>

        {/* Uniform Microsite Viewer */}
        {microsite && (
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 space-y-5">
            <div className="border-b border-slate-100 pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-slate-900 inline-flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-[#0B3D91]" />
                  {lang === 'ta' ? microsite.department.name_ta : microsite.department.name_en}
                </h2>
                <span className="text-xs px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-semibold">
                  Data Fiduciary: {microsite.department.data_fiduciary_name}
                </span>
              </div>
              {microsite.department.kyg_legacy_url && (
                <div className="text-xs text-slate-500 mt-1 inline-flex items-center gap-1">
                  KYG Legacy Redirect: <span className="font-mono">{microsite.department.kyg_legacy_url}</span>
                  <ExternalLink className="w-3 h-3" />
                </div>
              )}
            </div>

            {/* Schemes */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Active Schemes ({microsite.schemes.length})</h3>
              {microsite.schemes.map((s: any) => (
                <div key={s.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs flex justify-between gap-2">
                  <div>
                    <div className="font-bold text-slate-900">{lang === 'ta' ? s.title_ta : s.title_en}</div>
                    <div className="text-slate-500">{s.code} · {s.go_reference}</div>
                  </div>
                  <div className="font-bold text-[#0B3D91] shrink-0 tabular-nums">₹{s.budget_crore} Cr</div>
                </div>
              ))}
            </div>

            {/* e-Services */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 inline-flex items-center gap-1.5">
                <FileCheck2 className="w-3.5 h-3.5" /> Citizen e-Services ({microsite.services.length})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {microsite.services.map((sv: any) => (
                  <div key={sv.id} className="p-3 rounded-xl border border-slate-200 text-xs">
                    <div className="font-semibold text-slate-900">{lang === 'ta' ? sv.title_ta : sv.title_en}</div>
                    <div className="text-[11px] text-[#92400E] font-semibold mt-1">SLA pending GoTN confirmation (Q-003)</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Projects */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Tracked Projects ({microsite.projects.length})</h3>
              {microsite.projects.map((p: any) => (
                <Link
                  key={p.id}
                  to={`/vetri/${p.id}`}
                  className="block p-3 rounded-xl border border-slate-200 hover:border-[#0B3D91] text-xs"
                >
                  <div className="font-bold text-slate-900">{lang === 'ta' ? p.title_ta : p.title_en}</div>
                  <div className="text-slate-500 mt-0.5">{p.district_name_en} · {p.status} · Rating {p.avg_rating}/5</div>
                </Link>
              ))}
            </div>

            {/* G.O.s */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 inline-flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" /> Government Orders ({microsite.gos.length})
              </h3>
              {microsite.gos.map((g: any) => (
                <div key={g.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs flex justify-between">
                  <div>
                    <span className="font-bold text-[#0B3D91]">{g.go_number}</span> — {g.title_en}
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${g.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>
                    {g.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
