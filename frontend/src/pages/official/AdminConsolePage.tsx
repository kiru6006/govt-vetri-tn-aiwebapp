import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, RefreshCw, Shield, Sliders } from 'lucide-react';
import { api } from '../../services/api/client';
import { useAuthStore, useToastStore } from '../../store/useAppStore';

export const AdminConsolePage: React.FC = () => {
  const { user } = useAuthStore();
  const { push } = useToastStore();
  const qc = useQueryClient();
  const [tab, setTab] = useState<'flags' | 'audit' | 'breaches' | 'outbox' | 'drift'>('flags');
  const [breachTitle, setBreachTitle] = useState('');
  const [breachSummary, setBreachSummary] = useState('');

  const allowed = user && ['SUPER_ADMIN', 'EXECUTIVE_VIEWER'].includes(user.role);

  const { data: flags = [] } = useQuery({ queryKey: ['admin-flags'], queryFn: api.getFeatureFlags, enabled: Boolean(allowed) });
  const { data: auditLogs = [] } = useQuery({ queryKey: ['admin-audit'], queryFn: () => api.getAuditLogs({}), enabled: Boolean(allowed && tab === 'audit') });
  const { data: breaches = [] } = useQuery({ queryKey: ['admin-breaches'], queryFn: api.getBreaches, enabled: Boolean(allowed && tab === 'breaches') });
  const { data: outbox = [] } = useQuery({ queryKey: ['admin-outbox'], queryFn: api.getOutboxEvents, enabled: Boolean(allowed && tab === 'outbox') });
  const { data: drift } = useQuery({ queryKey: ['admin-drift'], queryFn: api.getModerationDrift, enabled: Boolean(allowed && tab === 'drift') });

  if (!allowed) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs text-slate-600">
        Switch to <strong>Super Admin (TNeGA)</strong> or <strong>CMO / Executive Viewer</strong> to access Admin Governance Console.
      </div>
    );
  }

  const toggleFlag = async (key: string, next: boolean) => {
    try {
      await api.updateFeatureFlag(key, next);
      qc.invalidateQueries({ queryKey: ['admin-flags'] });
      qc.invalidateQueries({ queryKey: ['admin-audit'] });
      push(`Flag ${key} set to ${next} (hash-chained AuditLog written).`, 'success');
    } catch (e: any) {
      push(e.message, 'error');
    }
  };

  const handleLogBreach = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.createBreach({ title: breachTitle, severity: 'HIGH', summary: breachSummary });
      setBreachTitle('');
      setBreachSummary('');
      qc.invalidateQueries({ queryKey: ['admin-breaches'] });
      push(`Incident ${res.id} logged — CERT-In 6-hour timer active!`, 'warning');
    } catch (err: any) {
      push(err.message, 'error');
    }
  };

  const handleReplay = async (id: string) => {
    try {
      await api.replayOutboxEvent(id);
      qc.invalidateQueries({ queryKey: ['admin-outbox'] });
      push(`Outbox event ${id} replayed idempotently.`, 'success');
    } catch (e: any) {
      push(e.message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900 inline-flex items-center gap-2">
          <Sliders className="w-5 h-5 text-[#0B3D91]" />
          Platform Governance, Feature Flags &amp; Audit Console
        </h1>
        <p className="text-xs text-slate-600">
          Append-only hash-chained Audit Log · Feature Flags · CERT-In 6-Hour Breach Register · Outbox Replay · AI Drift.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 text-xs">
        {[
          { id: 'flags', label: 'Feature Flags' },
          { id: 'audit', label: 'Hash-Chained Audit Logs' },
          { id: 'breaches', label: 'CERT-In 6h Breach Register' },
          { id: 'outbox', label: 'Outbox / DLQ Monitor' },
          { id: 'drift', label: 'AI Moderation Drift' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as any)}
            className={`px-3 py-1.5 rounded-lg font-semibold border ${
              tab === t.id ? 'bg-[#0B3D91] text-white border-[#0B3D91]' : 'bg-white text-slate-700 border-slate-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'flags' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          {flags.map((f: any) => (
            <div key={f.key} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3 text-xs">
              <div>
                <div className="font-mono font-bold text-slate-900">{f.key}</div>
                <div className="text-slate-600">{f.description}</div>
              </div>
              <button
                type="button"
                onClick={() => toggleFlag(f.key, !f.value)}
                className={`px-3 py-1.5 rounded-lg font-bold ${
                  f.value ? 'bg-emerald-700 text-white' : 'bg-slate-200 text-slate-800'
                }`}
              >
                {f.value ? 'ENABLED' : 'DISABLED'}
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === 'audit' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
          <div className="text-xs font-bold text-slate-500 inline-flex items-center gap-1.5">
            <Shield className="w-4 h-4 text-[#0B3D91]" /> Read-Only Append-Only Audit Ledger (SHA-256 Hash Chained)
          </div>
          {auditLogs.map((a: any) => (
            <div key={a.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs flex flex-wrap justify-between gap-2">
              <div>
                <span className="font-mono font-bold text-[#0B3D91]">{a.action}</span> · {a.entity_type} ({a.entity_id}) · Role: {a.actor_role}
                <div className="text-[10px] font-mono text-slate-500">Hash: {a.entry_hash?.slice(0, 24)}…</div>
              </div>
              <span className="text-[11px] text-slate-500">{a.created_at?.slice(0, 19)}</span>
            </div>
          ))}
        </div>
      )}

      {tab === 'breaches' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <form onSubmit={handleLogBreach} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 text-xs">
            <div className="font-bold text-sm text-red-900 inline-flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4" /> Log Security / Privacy Incident (CERT-In 6h SLA)
            </div>
            <input required value={breachTitle} onChange={(e) => setBreachTitle(e.target.value)} placeholder="Incident title..." className="w-full border border-slate-300 rounded-lg px-3 py-2" />
            <textarea required rows={3} value={breachSummary} onChange={(e) => setBreachSummary(e.target.value)} placeholder="Impact summary & containment steps..." className="w-full border border-slate-300 rounded-lg px-3 py-2" />
            <button type="submit" className="px-4 py-2 rounded-lg bg-red-700 text-white font-bold">Record Incident &amp; Start 6h Timer</button>
          </form>
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2 text-xs">
            <div className="font-bold text-sm text-slate-900">Recorded Incidents ({breaches.length})</div>
            {breaches.map((b: any) => (
              <div key={b.id} className="p-3 rounded-xl bg-red-50 border border-red-200 space-y-1">
                <div className="font-bold text-red-950">{b.id} · {b.title} ({b.severity})</div>
                <div className="text-slate-700">{b.summary}</div>
                <div className="font-mono text-[11px] text-red-800">CERT-In 6h Due: {b.cert_in_due_at?.slice(0, 19)}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'outbox' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2 text-xs">
          <div className="font-bold text-sm text-slate-900">Transactional Outbox Events ({outbox.length})</div>
          {outbox.map((e: any) => (
            <div key={e.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
              <div>
                <span className="font-mono font-bold text-[#0B3D91]">{e.event_type}</span> · {e.aggregate_id} · Status: <strong>{e.status}</strong> (Retries: {e.retry_count})
              </div>
              <button type="button" onClick={() => handleReplay(e.id)} className="px-2.5 py-1 rounded bg-[#0B3D91] text-white font-semibold inline-flex items-center gap-1">
                <RefreshCw className="w-3 h-3" /> Replay
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === 'drift' && drift && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200"><div className="text-slate-500">Evaluated</div><div className="text-xl font-bold">{drift.total_evaluated}</div></div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200"><div className="text-slate-500">Human Reviewed</div><div className="text-xl font-bold">{drift.human_reviewed}</div></div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200"><div className="text-slate-500">Appeals Overturned</div><div className="text-xl font-bold">{drift.appeals_overturned}</div></div>
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-[#166534]"><div className="font-semibold">Override Rate</div><div className="text-xl font-bold">{drift.override_rate_pct}%</div></div>
        </div>
      )}
    </div>
  );
};
