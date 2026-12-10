import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, Archive, ArrowRight, MessageSquarePlus, Star } from 'lucide-react';
import { api } from '../../services/api/client';
import { useA11yStore } from '../../store/useAppStore';

export const VetriDirectory: React.FC = () => {
  const { lang } = useA11yStore();
  const [searchParams] = useSearchParams();
  const [q, setQ] = useState(searchParams.get('q') || '');
  const [departmentId, setDepartmentId] = useState('');
  const [districtId, setDistrictId] = useState('');
  const [status, setStatus] = useState('');

  const { data: districts = [] } = useQuery({ queryKey: ['districts'], queryFn: api.getDistricts });
  const { data: departments = [] } = useQuery({ queryKey: ['departments'], queryFn: api.getDepartments });
  const { data: projects = [], isLoading } = useQuery({
    queryKey: ['projects', q, departmentId, districtId, status],
    queryFn: () => api.getProjects({ q, department_id: departmentId, district_id: districtId, status }),
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Vetri Tamil Nadu — Schemes &amp; Projects Directory</h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Transparent physical vs financial progress, verified citizen ratings, and 1-year auto-archive compliance.
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search project title / ID..."
          className="border border-slate-300 rounded-lg px-3 py-2 text-xs"
        />
        <select
          value={departmentId}
          onChange={(e) => setDepartmentId(e.target.value)}
          className="border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white"
        >
          <option value="">All Departments</option>
          {departments.map((d: any) => (
            <option key={d.id} value={d.id}>{d.name_en}</option>
          ))}
        </select>
        <select
          value={districtId}
          onChange={(e) => setDistrictId(e.target.value)}
          className="border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white"
        >
          <option value="">All Districts</option>
          {districts.map((d: any) => (
            <option key={d.id} value={d.id}>{d.name_en}</option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white"
        >
          <option value="">All Statuses</option>
          <option value="ONGOING">Ongoing</option>
          <option value="COMPLETED">Completed (&lt; 1 Year)</option>
          <option value="ARCHIVED">Archived (&gt; 1 Year · Read-Only)</option>
        </select>
      </div>

      {isLoading ? (
        <div className="text-sm text-slate-500">Loading projects…</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {projects.map((p: any) => {
            const gapAlert = p.financial_progress_pct - p.physical_progress_pct >= 15 || (p.avg_rating > 0 && p.avg_rating < 2.5);
            return (
              <div key={p.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] mb-1.5">
                    <span className="font-mono font-semibold text-slate-500">{p.id} · {p.district_name_en}</span>
                    <div className="flex items-center gap-1.5">
                      {gapAlert && !p.is_archived_readonly && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-semibold">
                          <AlertTriangle className="w-3 h-3" /> Delivery Gap Flagged
                        </span>
                      )}
                      <span
                        className={`px-2 py-0.5 rounded-full font-semibold ${
                          p.is_archived_readonly
                            ? 'bg-slate-200 text-slate-700'
                            : p.status === 'COMPLETED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-blue-100 text-[#0B3D91]'
                        }`}
                      >
                        {p.is_archived_readonly ? 'ARCHIVED (READ-ONLY)' : p.status}
                      </span>
                    </div>
                  </div>

                  <Link to={`/vetri/${p.id}`} className="font-bold text-slate-900 hover:text-[#0B3D91] text-base leading-snug block">
                    {lang === 'ta' ? p.title_ta : p.title_en}
                  </Link>
                  <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                    {lang === 'ta' ? p.summary_ta : p.summary_en}
                  </p>

                  <div className="mt-3 grid grid-cols-3 gap-2 bg-slate-50 rounded-xl p-2.5 text-xs tabular-nums border border-slate-100">
                    <div>
                      <div className="text-[10px] text-slate-500">Sanctioned</div>
                      <div className="font-bold text-slate-900">₹{(p.sanctioned_amount_inr / 1e7).toFixed(1)} Cr</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500">Fin vs Phy</div>
                      <div className="font-bold text-slate-900">{p.financial_progress_pct}% / {p.physical_progress_pct}%</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500">Citizen Rating</div>
                      <div className="font-bold text-slate-900 inline-flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                        {p.avg_rating} ({p.rating_count})
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <Link
                    to={`/vetri/${p.id}`}
                    className="text-xs font-semibold text-[#0B3D91] hover:underline inline-flex items-center gap-1"
                  >
                    Inspect Unified Thread ({p.linked_demands_count}) <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  {p.is_archived_readonly ? (
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 font-medium">
                      <Archive className="w-3.5 h-3.5" /> Archived &gt; 1 yr
                    </span>
                  ) : (
                    <Link
                      to={`/makkal?compose=1&project_id=${p.id}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold"
                    >
                      <MessageSquarePlus className="w-3.5 h-3.5" /> Raise Demand
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
