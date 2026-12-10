import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BookPlus } from 'lucide-react';
import { api } from '../../services/api/client';
import { useAuthStore, useToastStore } from '../../store/useAppStore';
import { can } from '../../auth/policy';
import { ScopeBanner } from '../../components/common/RoleGuardsAndBanners';
import { CompactDataTable, StatusBadge, StatusMetric } from '../../components/command/CommandPrimitives';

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
  const { data: dataSources } = useQuery({
    queryKey: ['data-sources'],
    queryFn: api.getDataSources,
    enabled: Boolean(user?.is_official),
  });

  const handleStatusUpdate = async (projectId: string, nextStatus: string) => {
    try {
      const res = await api.cmsUpdateProjectStatus(projectId, { status: nextStatus });
      qc.invalidateQueries({ queryKey: ['cms-projects'] });
      qc.invalidateQueries({ queryKey: ['command-summary'] });
      qc.invalidateQueries({ queryKey: ['notifications'] });
      push(`Project ${projectId} → ${res.to} (${res.citizens_notified} linked citizens notified)`, 'success');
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
      push(`${res.go_number} indexed into Active Bilingual RAG`, 'success');
    } catch (err: any) {
      push(err.message, 'error');
    }
  };

  if (!user?.is_official) {
    return <div className="text-xs text-slate-600">Select DPMU Admin or Super Admin role to open Data &amp; Content Operations.</div>;
  }

  const sources = dataSources?.sources || [];
  const openFlags = hygiene.filter((h: any) => h.status === 'OPEN').length;
  const failedSources = sources.filter((s: any) => s.status === 'FAILED').length;
  const delayedSources = sources.filter((s: any) => s.status === 'DELAYED').length;

  return (
    <div className="space-y-5">
      <ScopeBanner />

      {!can(user, 'cms:publish') && (
        <div className="px-3 py-2 rounded-lg bg-amber-50 border border-amber-300 text-[#92400E] text-xs font-semibold">
          Draft-Only Mode ({user.role}): Publishing requires DPMU Admin approval.
        </div>
      )}

      <h1 className="text-lg sm:text-xl font-bold text-slate-900">DPMU Data Operations &amp; Content Manager</h1>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        <StatusMetric label="Managed Projects" value={projects.length} />
        <StatusMetric label="Open Hygiene Flags" value={openFlags} status={openFlags ? 'WARNING' : 'NORMAL'} />
        <StatusMetric label="Healthy Feeds" value={sources.filter((s: any) => s.status === 'HEALTHY').length} />
        <StatusMetric label="Delayed Feeds" value={delayedSources} status={delayedSources ? 'WARNING' : 'NORMAL'} />
        <StatusMetric label="Failed Feeds" value={failedSources} status={failedSources ? 'CRITICAL' : 'NORMAL'} />
      </div>

      {/* Data Hygiene Queue Table */}
      <section className="space-y-2">
        <h2 className="font-bold text-slate-900 text-sm">Data Quality &amp; Conflict Queue ({hygiene.length})</h2>
        <CompactDataTable
          headers={['Exception', 'Entity', 'Details', 'Status']}
          rows={hygiene.map((h: any) => [
            <span key="t" className="font-bold text-[#92400E]">{h.exception_type}</span>,
            <span key="e" className="font-mono text-[11px] text-slate-600">{h.entity_type} · {h.entity_id}</span>,
            <span key="d" className="text-slate-800">{h.description}</span>,
            <StatusBadge key="s" status={h.status === 'OPEN' ? (h.exception_type === 'GHOST_VACANCY' ? 'CRITICAL' : 'WARNING') : 'COMPLETED'} compact />,
          ])}
          emptyText="No open data hygiene exceptions."
        />
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Project Lifecycle Table */}
        <section className="lg:col-span-2 space-y-2">
          <h2 className="font-bold text-slate-900 text-sm">Project Lifecycle Control ({projects.length})</h2>
          <CompactDataTable
            headers={['Project', 'Progress', 'Status', 'Update']}
            rows={projects.map((p: any) => [
              <div key="t" className="max-w-xs">
                <div className="font-mono text-[10px] text-slate-500">{p.id} · {p.district_name_en}</div>
                <div className="font-semibold text-slate-900 line-clamp-1">{p.title_en}</div>
              </div>,
              <span key="pr" className="tabular-nums text-slate-700">{p.financial_progress_pct}% / {p.physical_progress_pct}%</span>,
              <span key="st" className="font-semibold text-slate-800">{p.status}</span>,
              can(user, 'cms:publish') ? (
                <div key="btn" className="flex flex-wrap gap-1">
                  {['ONGOING', 'COMPLETED', 'ARCHIVED'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      disabled={p.status === st}
                      onClick={() => handleStatusUpdate(p.id, st)}
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                        p.status === st ? 'bg-slate-200 text-slate-500' : 'bg-[#0B3D91] text-white hover:bg-blue-900'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              ) : (
                <span key="ro" className="text-[11px] text-slate-400">Draft only</span>
              ),
            ])}
          />
        </section>

        {/* G.O. Ingestion Form */}
        <section className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 h-fit">
          <h2 className="font-bold text-slate-900 text-sm inline-flex items-center gap-1.5">
            <BookPlus className="w-4 h-4 text-[#0B3D91]" />
            Ingest Government Order
          </h2>
          <form onSubmit={handleExtractGo} className="space-y-2.5 text-xs">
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
              rows={4}
              value={goText}
              onChange={(e) => setGoText(e.target.value)}
              placeholder="Paste G.O. text for Active Bilingual RAG indexing..."
              className="w-full border border-slate-300 rounded-lg px-3 py-2"
            />
            <button type="submit" className="w-full py-2 rounded-lg bg-[#0B3D91] text-white font-semibold">
              Publish &amp; Index G.O.
            </button>
          </form>
        </section>
      </div>
    </div>
  );
};
