import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, BookPlus, RefreshCw } from 'lucide-react';
import { api } from '../../services/api/client';
import { useAuthStore, useToastStore } from '../../store/useAppStore';
import { can } from '../../auth/policy';
import { ScopeBanner } from '../../components/common/RoleGuardsAndBanners';

export const DPMUCmsPage: React.FC = () => {
  const { user } = useAuthStore();
  const { push } = useToastStore();
  const qc = useQueryClient();

  const [goNum, setGoNum] = useState('G.O.(Ms) No. 155');
  const [goDept, setGoDept] = useState('DEPT-MAWS');
  const [goText, setGoText] = useState('');

  const { data: projects = [] } = useQuery({ queryKey: ['cms-projects'], queryFn: () => api.getProjects({}) });
  const { data: hygiene = [] } = useQuery({
    queryKey: ['data-hygiene', user?.role],
    queryFn: api.getDataHygiene,
    enabled: Boolean(user?.is_official),
  });

  const handleStatusUpdate = async (projectId: string, nextStatus: string) => {
    try {
      const res = await api.cmsUpdateProjectStatus(projectId, { status: nextStatus });
      qc.invalidateQueries({ queryKey: ['cms-projects'] });
      qc.invalidateQueries({ queryKey: ['notifications'] });
      push(`Project ${projectId} → ${res.to} (${res.citizens_notified} linked citizens notified!)`, 'success');
    } catch (e: any) {
      push(e.message, 'error');
    }
  };

  const handleExtractGo = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.cmsExtractGo({ go_number: goNum, department_id: goDept, raw_text: goText });
      setGoText('');
      qc.invalidateQueries({ queryKey: ['home'] });
      push(`${res.go_number} indexed into Active Bilingual RAG!`, 'success');
    } catch (err: any) {
      push(err.message, 'error');
    }
  };

  if (!user?.is_official) {
    return <div className="text-sm text-slate-600">Switch to DPMU CMS Admin or Super Admin to manage projects &amp; G.O.s.</div>;
  }

  return (
    <div className="space-y-6">
      <ScopeBanner />
      {!can(user, 'cms:publish') && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-[#92400E] text-xs font-semibold">
          Draft-Only Mode ({user.role}): Publishing project statuses and G.O.s requires DPMU Admin approval.
        </div>
      )}
      <div>
        <h1 className="text-xl font-bold text-slate-900">DPMU Content Manager &amp; Autonomous Data Hygiene</h1>
        <p className="text-xs text-slate-600">
          Update project statuses (auto-notifies linked Makkal Arangam citizens), ingest G.O.s into RAG, and resolve scanner exceptions.
        </p>
      </div>

      {/* Autonomous Data Hygiene Queue */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <h2 className="font-bold text-slate-900 text-sm inline-flex items-center gap-1.5">
          <AlertTriangle className="w-4 h-4 text-amber-600" />
          Autonomous Data Quality &amp; Conflict Scanner ({hygiene.length} Flags)
        </h2>
        <div className="space-y-2">
          {hygiene.map((h: any) => (
            <div key={h.id} className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs flex justify-between gap-2">
              <div>
                <span className="font-bold text-amber-950">{h.exception_type}</span> · {h.entity_type} ({h.entity_id})
                <div className="text-slate-800 mt-0.5">{h.description}</div>
              </div>
              <span className="px-2 py-0.5 rounded bg-white border border-amber-300 text-amber-900 font-bold h-fit">{h.status}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Project Status Lifecycle Control */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <h2 className="font-bold text-slate-900 text-sm inline-flex items-center gap-1.5">
            <RefreshCw className="w-4 h-4 text-[#0B3D91]" />
            Project Status Updates (Triggers Cross-Platform Citizen Alerts)
          </h2>
          <div className="space-y-2.5">
            {projects.map((p: any) => (
              <div key={p.id} className="p-3 rounded-xl border border-slate-200 text-xs space-y-2">
                <div className="font-bold text-slate-900">{p.id} · {p.title_en}</div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-slate-500">Current: <strong>{p.status}</strong></span>
                  {can(user, 'cms:publish') && (
                    <div className="flex gap-1.5">
                      {['ONGOING', 'COMPLETED', 'ARCHIVED'].map((st) => (
                        <button
                          key={st}
                          type="button"
                          disabled={p.status === st}
                          onClick={() => handleStatusUpdate(p.id, st)}
                          className={`px-2 py-1 rounded text-[11px] font-semibold ${
                            p.status === st ? 'bg-slate-200 text-slate-500' : 'bg-[#0B3D91] text-white hover:bg-blue-900'
                          }`}
                        >
                          Set {st}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* AI G.O. Ingestion for RAG */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 h-fit">
          <h2 className="font-bold text-slate-900 text-sm inline-flex items-center gap-1.5">
            <BookPlus className="w-4 h-4 text-[#0B3D91]" />
            Ingest Government Order (Auto-Indexes for Active Bilingual RAG)
          </h2>
          <form onSubmit={handleExtractGo} className="space-y-3 text-xs">
            <input
              required
              value={goNum}
              onChange={(e) => setGoNum(e.target.value)}
              placeholder="G.O.(Ms) No. ..."
              className="w-full border border-slate-300 rounded-lg px-3 py-2"
            />
            <select
              value={goDept}
              onChange={(e) => setGoDept(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"
            >
              <option value="DEPT-MAWS">Municipal Admin &amp; Water Supply</option>
              <option value="DEPT-HWY">Highways &amp; Minor Ports</option>
              <option value="DEPT-HFW">Health &amp; Family Welfare</option>
              <option value="DEPT-ITDS">AI, IT &amp; Digital Services</option>
            </select>
            <textarea
              required
              rows={5}
              value={goText}
              onChange={(e) => setGoText(e.target.value)}
              placeholder="Paste Government Order text (first line becomes title; indexed immediately for Vetri AI Copilot citations)..."
              className="w-full border border-slate-300 rounded-lg px-3 py-2"
            />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-[#0B3D91] text-white font-semibold">
              Publish &amp; Index G.O. for AI RAG
            </button>
          </form>
        </section>
      </div>
    </div>
  );
};
