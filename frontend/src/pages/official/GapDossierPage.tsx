import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpen, CheckCircle2, FileCheck, Phone, Send, Sparkles } from 'lucide-react';
import { api } from '../../services/api/client';
import { useAuthStore, useCopilotStore, useToastStore } from '../../store/useAppStore';
import { can } from '../../auth/policy';
import { AIDraftLabel, ScopeBanner } from '../../components/common/RoleGuardsAndBanners';

export const GapDossierPage: React.FC = () => {
  const { entityType, entityId } = useParams<{ entityType: string; entityId: string }>();
  const { user } = useAuthStore();
  const { push } = useToastStore();
  const { setContext } = useCopilotStore();
  const qc = useQueryClient();

  const [atrEn, setAtrEn] = useState('');
  const [atrTa, setAtrTa] = useState('');
  const [evidenceText, setEvidenceText] = useState('');
  const [aiAssisted, setAiAssisted] = useState(false);

  const [dirNotes, setDirNotes] = useState('');
  const [dirDraft, setDirDraft] = useState<any>(null);

  useEffect(() => {
    setContext(entityType || null, entityId || null);
    return () => setContext(null, null);
  }, [entityType, entityId, setContext]);

  const { data: dossier, isLoading } = useQuery({
    queryKey: ['dossier', entityType, entityId],
    queryFn: () => api.getDossier(entityType!, entityId!),
    enabled: Boolean(entityType && entityId),
  });

  if (isLoading || !dossier) return <div className="text-sm text-slate-500">Building 5-Question Investigation Dossier…</div>;

  const handleAiDraftAtr = async () => {
    if (entityType !== 'DEMAND') return;
    try {
      const res = await api.draftAtr(entityId!);
      setAtrEn(res.summary_en);
      setAtrTa(res.summary_ta);
      setEvidenceText(res.evidence_checklist.join('; '));
      setAiAssisted(true);
      push('AI bilingual ATR draft ready for your review & approval.', 'success');
    } catch (e: any) {
      push(e.message, 'error');
    }
  };

  const handlePublishAtr = async (e: React.FormEvent) => {
    e.preventDefault();
    if (entityType !== 'DEMAND') return;
    try {
      await api.publishAtr(entityId!, {
        summary_en: atrEn,
        summary_ta: atrTa,
        evidence_summary: evidenceText,
        ai_draft_assisted: aiAssisted,
      });
      qc.invalidateQueries({ queryKey: ['dossier', entityType, entityId] });
      push('Official ATR published & citizen notified for verification!', 'success');
    } catch (err: any) {
      push(err.message, 'error');
    }
  };

  const handleExtractDirective = async () => {
    if (!dirNotes.trim()) return;
    try {
      const res = await api.extractDirective({
        notes: dirNotes,
        source_type: entityType || 'GAP',
        source_id: entityId || '',
      });
      setDirDraft(res);
      push('AI extracted structured Directive — confirm to mint DIR-2026-XXXX.', 'info');
    } catch (e: any) {
      push(e.message, 'error');
    }
  };

  const handleConfirmDirective = async () => {
    if (!dirDraft) return;
    try {
      const res = await api.createDirective({
        source_type: dirDraft.source_type,
        source_id: dirDraft.source_id,
        assigned_position_id: dirDraft.suggested_position_id,
        title: dirDraft.title,
        action_required: dirDraft.action_required,
        evidence_required: dirDraft.evidence_required,
        due_date: dirDraft.suggested_due_date,
      });
      setDirDraft(null);
      setDirNotes('');
      qc.invalidateQueries({ queryKey: ['dossier', entityType, entityId] });
      push(`Directive ${res.directive_code} minted & assigned!`, 'success');
    } catch (e: any) {
      push(e.message, 'error');
    }
  };

  const handleRevealPii = async (positionId: string) => {
    try {
      const res = await api.revealPii('POSITION', positionId, `Official review of ${entityType} ${entityId}`);
      push(`Audited CUG Reveal: ${res.revealed.incumbent} · ${res.revealed.cug_mobile || res.revealed.office_phone}`, 'info');
    } catch (e: any) {
      push(e.message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <ScopeBanner />
      <div className="flex items-center justify-between text-xs">
        <Link to="/official/cockpit" className="text-[#0B3D91] font-semibold hover:underline">
          ← Back to Action Cockpit
        </Link>
        <span className="font-mono text-slate-500">5-Question Investigation Dossier · {dossier.entity_type} {dossier.entity_id}</span>
      </div>

      <h1 className="text-xl font-bold text-slate-900">{dossier.title}</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Q1 Structured Key-Value Grid (Zero Raw JSON) */}
        <section className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
          <div className="text-xs font-bold uppercase text-[#0B3D91]">Q1 · What Is the Verified Status &amp; History?</div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {Object.entries(dossier.q1_verified_status || {}).map(([k, v]) => (
              <div key={k} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">{k.replaceAll('_', ' ')}</div>
                <div className="font-bold text-slate-900 mt-0.5 break-words">
                  {typeof v === 'object' && v !== null ? ((v as any).title_en || (v as any).id || 'Linked') : String(v ?? 'Not Available')}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Q2 */}
        <section className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
          <div className="text-xs font-bold uppercase text-amber-800">Q2 · What Is the Exact Gap / Root Blocker?</div>
          <p className="text-sm text-slate-800 leading-relaxed">{dossier.q2_exact_gap}</p>
        </section>

        {/* Q3 */}
        <section className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
          <div className="text-xs font-bold uppercase text-slate-600">Q3 · What Evidence &amp; Citizen Impact Proves It?</div>
          {dossier.q3_evidence.length === 0 ? (
            <p className="text-xs text-slate-500">No linked sub-records yet.</p>
          ) : (
            <div className="space-y-2">
              {dossier.q3_evidence.map((ev: any, idx: number) => (
                <div key={idx} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                  <span className="font-bold text-[#0B3D91]">{ev.type}</span> · {ev.tracking_id || ev.id}
                  <div className="text-slate-700 mt-0.5">{ev.title || ev.summary}</div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Q4: Dual-Contact Accountability */}
        <section className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
          <div className="text-xs font-bold uppercase text-slate-600">Q4 · Who Owns the Fix (Dual-Contact Action Team)?</div>
          {[dossier.q4_accountability.primary_contact, dossier.q4_accountability.field_contact]
            .filter(Boolean)
            .map((c: any, idx: number) => (
              <div key={c.position_id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs">
                <div>
                  <div className="text-[10px] font-bold uppercase text-[#0B3D91]">
                    {idx === 0 ? 'Primary Decision Maker' : 'Secondary Field Contact'}
                  </div>
                  <div className="font-bold text-slate-900">{c.title_en}</div>
                  <div className="text-slate-600">{c.incumbent_name_en}</div>
                </div>
                {can(user, 'pii:reveal') && c.position_id !== 'NOT_AVAILABLE' && (
                  <button
                    type="button"
                    onClick={() => handleRevealPii(c.position_id)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-white font-semibold inline-flex items-center gap-1 shrink-0"
                  >
                    <Phone className="w-3 h-3" /> Reveal CUG (Audited)
                  </button>
                )}
              </div>
            ))}
          {dossier.q4_accountability.active_directives.length > 0 && (
            <div className="space-y-1 pt-1">
              <div className="text-[11px] font-bold text-slate-500">Tracked Directives</div>
              {dossier.q4_accountability.active_directives.map((dr: any) => (
                <div key={dr.id} className="p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-xs flex justify-between">
                  <span className="font-mono font-bold text-emerald-900">{dr.directive_code}</span>
                  <span className="text-slate-700">{dr.stage} · Due {dr.due_date.slice(0, 10)}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Q5: AI Solution & Action Studio */}
      <section className="bg-white rounded-2xl border-2 border-[#0B3D91] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-bold uppercase text-[#0B3D91] inline-flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-amber-500" />
            Q5 · AI Solution &amp; Action Studio (Human-in-the-Loop Approval Required)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {dossier.q5_ai_solutions.active_go_citations.map((g: any) => (
              <span key={g.go_id} className="inline-flex items-center gap-1 text-[11px] px-2.5 py-0.5 rounded-full bg-blue-50 text-[#0B3D91] font-semibold border border-blue-200">
                <BookOpen className="w-3 h-3" /> {g.go_number}
              </span>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* ATR Publisher (Capability-Gated: Nodal Officer / Super Admin) */}
          {entityType === 'DEMAND' && can(user, 'atr:publish') && (
            <form onSubmit={handlePublishAtr} className="space-y-2.5 p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold text-sm text-slate-900 inline-flex items-center gap-1.5">
                  <FileCheck className="w-4 h-4 text-[#166534]" /> Publish Official Bilingual ATR
                </h3>
                {aiAssisted && <AIDraftLabel />}
                <button
                  type="button"
                  onClick={handleAiDraftAtr}
                  className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1"
                >
                  <Sparkles className="w-3 h-3" /> AI Draft ATR
                </button>
              </div>
              <textarea
                required
                rows={3}
                value={atrEn}
                onChange={(e) => setAtrEn(e.target.value)}
                placeholder="Official ATR summary (English)..."
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white"
              />
              <textarea
                rows={2}
                value={atrTa}
                onChange={(e) => setAtrTa(e.target.value)}
                placeholder="அதிகாரப்பூர்வ நடவடிக்கை அறிக்கை (தமிழ்)..."
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white"
              />
              <input
                value={evidenceText}
                onChange={(e) => setEvidenceText(e.target.value)}
                placeholder="Evidence / Circular / Geo-tagged inspection ref..."
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white"
              />
              <button
                type="submit"
                className="w-full py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" /> Approve &amp; Publish Official ATR
              </button>
            </form>
          )}

          {/* Chat-to-Directive Extractor (Capability-Gated: Collector / CMO / Super Admin) */}
          {can(user, 'directive:issue') && (
            <div className="space-y-2.5 p-4 rounded-xl bg-slate-50 border border-slate-200">
            <h3 className="font-bold text-sm text-slate-900">Mint Official Directive (DIR-2026-XXXX)</h3>
            <textarea
              rows={3}
              value={dirNotes}
              onChange={(e) => setDirNotes(e.target.value)}
              placeholder="Type review notes (e.g., 'Direct TWAD Nodal Officer to complete Sellur OHT valve test and submit geo-tagged proof within 72 hours')..."
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white"
            />
            <button
              type="button"
              onClick={handleExtractDirective}
              className="px-3.5 py-2 rounded-lg bg-[#0B3D91] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" /> Extract Structured Directive
            </button>

            {dirDraft && (
              <div className="p-3 rounded-xl bg-white border border-blue-300 text-xs space-y-1.5">
                <div className="font-bold text-[#0B3D91]">{dirDraft.title}</div>
                <div>Assignee: <strong>{dirDraft.suggested_position_title}</strong></div>
                <div>Evidence: {dirDraft.evidence_required}</div>
                <button
                  type="button"
                  onClick={handleConfirmDirective}
                  className="mt-1 px-3 py-1.5 rounded-lg bg-emerald-700 text-white font-bold inline-flex items-center gap-1"
                >
                  <Send className="w-3.5 h-3.5" /> Confirm &amp; Mint Directive
                </button>
              </div>
            )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
