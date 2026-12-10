import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, ClipboardList, Database, FileCheck, GitMerge, MapPin, ShieldAlert } from 'lucide-react';
import { api } from '../../services/api/client';
import { useAuthStore, useToastStore } from '../../store/useAppStore';

export const AccountabilityHubPage: React.FC = () => {
  const { user } = useAuthStore();
  const { push } = useToastStore();
  const qc = useQueryClient();
  const [tab, setTab] = useState<'brief' | 'blockers' | 'decisions' | 'sources' | 'field'>('brief');

  const [fvNotes, setFvNotes] = useState('');
  const [fvSyncState, setFvSyncState] = useState<'IDLE' | 'SAVED_ON_DEVICE' | 'SYNCED'>('IDLE');
  const [decIssue, setDecIssue] = useState('');
  const [decText, setDecText] = useState('');

  const isOff = Boolean(user?.is_official);

  const { data: brief } = useQuery({ queryKey: ['exec-brief'], queryFn: api.getExecutiveBrief, enabled: isOff });
  const { data: blockers = [] } = useQuery({ queryKey: ['cross-blockers'], queryFn: api.getCrossDeptCases, enabled: isOff });
  const { data: decisions = [] } = useQuery({ queryKey: ['decisions'], queryFn: api.getDecisions, enabled: isOff });
  const { data: dataSources } = useQuery({ queryKey: ['data-sources'], queryFn: api.getDataSources, enabled: isOff });
  const { data: fieldVerifs = [] } = useQuery({ queryKey: ['field-verifs'], queryFn: api.getFieldVerifications, enabled: isOff });

  if (!isOff) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs text-slate-600">
        <ShieldAlert className="w-7 h-7 text-[#92400E] mx-auto mb-2" />
        Switch to Official role (CMO / Collector / Nodal Officer) to open Accountability &amp; Execution Hub.
      </div>
    );
  }

  const handleCloseBlocker = async (id: string) => {
    try {
      await api.closeCrossDeptCase(id, 'EVD-001');
      qc.invalidateQueries({ queryKey: ['cross-blockers'] });
      push(`Cross-dept blocker ${id} closed with verified Evidence EVD-001.`, 'success');
    } catch (e: any) {
      push(e.message, 'error');
    }
  };

  const handleRecordDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createDecision({ meeting_ref: 'CS-REVIEW-2026', issue: decIssue, decision: decText });
      setDecIssue('');
      setDecText('');
      qc.invalidateQueries({ queryKey: ['decisions'] });
      push('Executive decision recorded in immutable register.', 'success');
    } catch (err: any) {
      push(err.message, 'error');
    }
  };

  const handleFieldSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem('vetri_fv_draft', fvNotes);
    setFvSyncState('SAVED_ON_DEVICE');
    try {
      await api.createFieldVerification({
        entity_type: 'PROJECT',
        entity_id: 'VTN-PRJ-2026-001',
        geo_lat: 9.951,
        geo_lng: 78.132,
        notes: fvNotes,
        recommendation: 'MODIFY',
      });
      setFvNotes('');
      setFvSyncState('SYNCED');
      qc.invalidateQueries({ queryKey: ['field-verifs'] });
      push('Geo-tagged field verification synced successfully!', 'success');
    } catch (err: any) {
      push(`Saved on device (sync pending): ${err.message}`, 'warning');
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Accountability Graph, Cross-Dept Execution &amp; Field Verification</h1>
        <p className="text-xs text-slate-600">
          Evidence classes E1–E6 · Inter-departmental blockers · Executive Decision Register · Data-source health · Offline-safe field inspections.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 text-xs">
        {[
          { id: 'brief', label: '1-Page Executive Brief', icon: ClipboardList },
          { id: 'blockers', label: 'Cross-Dept Blockers', icon: GitMerge },
          { id: 'decisions', label: 'Decision Register', icon: FileCheck },
          { id: 'sources', label: 'Data Source Health', icon: Database },
          { id: 'field', label: 'Field Verification', icon: MapPin },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as any)}
              className={`px-3 py-1.5 rounded-lg font-semibold border inline-flex items-center gap-1.5 ${
                tab === t.id ? 'bg-[#0B3D91] text-white border-[#0B3D91]' : 'bg-white text-slate-700 border-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'brief' && brief && (
        <div className="space-y-4">
          <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-[#0B3D91] text-xs font-medium">
            {brief.disclaimer}
          </div>
          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="bg-white rounded-xl border border-slate-200 p-4"><div className="text-slate-500">Open Cross-Dept Blockers</div><div className="text-2xl font-bold">{brief.open_cross_dept_blockers}</div></div>
            <div className="bg-white rounded-xl border border-slate-200 p-4"><div className="text-slate-500">Healthy Feeds</div><div className="text-2xl font-bold text-[#166534]">{brief.data_source_health.healthy}</div></div>
            <div className="bg-white rounded-xl border border-slate-200 p-4"><div className="text-slate-500">Delayed / Failed Feeds</div><div className="text-2xl font-bold text-[#92400E]">{brief.data_source_health.delayed + brief.data_source_health.failed}</div></div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2 text-xs">
            <div className="font-bold text-sm text-slate-900">Top Priority Findings Requiring Review</div>
            {brief.top_gaps.map((g: any) => (
              <div key={g.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="font-bold text-slate-900">[{Math.round(g.priority_score)}/100 · {g.gap_type}] · Confidence: {g.confidence_state}</div>
                <div className="text-slate-700 mt-0.5">{g.why_important}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'blockers' && (
        <div className="space-y-3">
          {blockers.map((b: any) => (
            <div key={b.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2 text-xs">
              <div className="flex justify-between font-bold">
                <span className="text-[#0B3D91]">{b.id} · Lead: {b.lead_department_id} · Supporting: {(b.supporting_dept_ids || []).join(', ')}</span>
                <span className="px-2 py-0.5 rounded bg-amber-100 text-[#92400E]">{b.status}</span>
              </div>
              <div className="font-bold text-sm text-slate-900">{b.title}</div>
              <p className="text-slate-700">{b.blocker_summary}</p>
              {b.recovery_plan && <div className="p-2 rounded bg-blue-50 text-[#0B3D91]">Recovery Plan: {b.recovery_plan}</div>}
              {b.status === 'OPEN' && (
                <button type="button" onClick={() => handleCloseBlocker(b.id)} className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white font-semibold inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Close with Verified Evidence (EVD-001)
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'decisions' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <form onSubmit={handleRecordDecision} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 text-xs h-fit">
            <div className="font-bold text-sm text-slate-900">Record Formal Review Decision</div>
            <input required value={decIssue} onChange={(e) => setDecIssue(e.target.value)} placeholder="Issue under review..." className="w-full border border-slate-300 rounded-lg px-3 py-2" />
            <textarea required rows={3} value={decText} onChange={(e) => setDecText(e.target.value)} placeholder="Binding decision & conditions..." className="w-full border border-slate-300 rounded-lg px-3 py-2" />
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#0B3D91] text-white font-semibold">Save to Decision Register</button>
          </form>
          <div className="space-y-2.5">
            {decisions.map((d: any) => (
              <div key={d.id} className="bg-white rounded-xl border border-slate-200 p-4 text-xs space-y-1">
                <div className="font-mono font-bold text-[#0B3D91]">{d.id} · {d.meeting_ref}</div>
                <div className="font-bold text-slate-900">{d.issue}</div>
                <p className="text-slate-700">{d.decision}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'sources' && dataSources && (
        <div className="space-y-3">
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-[#92400E] text-xs font-semibold">
            {dataSources.disclaimer}
          </div>
          {dataSources.sources.map((s: any) => (
            <div key={s.id} className="bg-white rounded-xl border border-slate-200 p-4 text-xs flex flex-wrap justify-between gap-2">
              <div>
                <div className="font-bold text-sm text-slate-900">{s.system_name} ({s.department_id})</div>
                <div className="text-slate-600">Steward: {s.steward_name} · Cadence: {s.frequency} · Records: {s.record_count}</div>
              </div>
              <span className={`px-2.5 py-1 rounded-full font-bold h-fit ${s.status === 'HEALTHY' ? 'bg-emerald-100 text-[#166534]' : s.status === 'DELAYED' ? 'bg-amber-100 text-[#92400E]' : 'bg-red-100 text-red-900'}`}>
                {s.status}
              </span>
            </div>
          ))}
        </div>
      )}

      {tab === 'field' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <form onSubmit={handleFieldSubmit} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 text-xs h-fit">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-slate-900">Mobile Geo-Tagged Field Inspection</span>
              <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono">
                Sync: {fvSyncState}
              </span>
            </div>
            <textarea required rows={3} value={fvNotes} onChange={(e) => setFvNotes(e.target.value)} placeholder="Enter field observations for VTN-PRJ-2026-001 (saved locally before sync)..." className="w-full border border-slate-300 rounded-lg px-3 py-2" />
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#0B3D91] text-white font-semibold">Submit Field Verification</button>
          </form>
          <div className="space-y-2.5">
            {fieldVerifs.map((f: any) => (
              <div key={f.id} className="bg-white rounded-xl border border-slate-200 p-4 text-xs space-y-1">
                <div className="font-mono font-bold text-[#0B3D91]">{f.id} · {f.entity_id} · {f.recommendation}</div>
                <p className="text-slate-700">{f.notes}</p>
                <div className="text-slate-500">Supervisor: {f.supervisor_status}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
