import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Archive,
  CheckCircle2,
  ExternalLink,
  MessageSquarePlus,
  Phone,
  ShieldCheck,
  Star,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { api } from '../../services/api/client';
import { useA11yStore, useAuthStore, useCopilotStore, useToastStore } from '../../store/useAppStore';

export const ProjectDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { lang } = useA11yStore();
  const { user, setAuthModalOpen } = useAuthStore();
  const { push } = useToastStore();
  const { setContext } = useCopilotStore();
  const qc = useQueryClient();

  const [stance, setStance] = useState<'SUPPORT' | 'OPPOSE' | 'NEUTRAL'>('SUPPORT');
  const [rating, setRating] = useState(4);
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setContext('PROJECT', id || null);
    return () => setContext(null, null);
  }, [id, setContext]);

  const { data, isLoading } = useQuery({
    queryKey: ['project', id],
    queryFn: () => api.getProjectDetail(id!),
    enabled: Boolean(id),
  });

  if (isLoading || !data) return <div className="text-sm text-slate-500">Loading project dossier…</div>;

  const { project: p, assets, unified_thread } = data;

  const handleFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.submitProjectFeedback(p.id, {
        stance,
        rating_overall: rating,
        rating_quality: rating,
        rating_timeliness: rating,
        rating_accessibility: rating,
        body,
        language: lang,
      });
      setBody('');
      qc.invalidateQueries({ queryKey: ['project', id] });
      push(`Feedback ${res.moderation_status}: ${res.art19_note}`, res.moderation_status === 'APPROVED' ? 'success' : 'warning');
    } catch (err: any) {
      push(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 4-Level Breadcrumb */}
      <nav className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
        <Link to="/vetri" className="hover:underline text-[#0B3D91] font-medium">Vetri TN</Link>
        <span>/</span>
        <span>{p.department_name_en}</span>
        {p.scheme_title_en && (
          <>
            <span>/</span>
            <span>{p.scheme_title_en}</span>
          </>
        )}
        <span>/</span>
        <span className="font-mono font-semibold text-slate-800">{p.id}</span>
      </nav>

      {/* Auto-Archive Read-Only Banner */}
      {p.is_archived_readonly && (
        <div className="p-4 rounded-xl bg-slate-200 border border-slate-300 text-slate-900 flex items-center gap-3 text-sm font-medium">
          <Archive className="w-5 h-5 shrink-0 text-slate-700" />
          <div>
            <strong>Read-Only Archive Mode (G.O.(Ms) No. 31):</strong> Completed over 1 year ago ({p.completed_at?.slice(0, 10)}). New comments, ratings, and linked demands are disabled.
          </div>
        </div>
      )}

      {/* Project Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1 max-w-3xl">
            <h1 className="text-xl font-bold text-slate-900">{lang === 'ta' ? p.title_ta : p.title_en}</h1>
            <p className="text-sm text-slate-600">{lang === 'ta' ? p.summary_ta : p.summary_en}</p>
          </div>
          {!p.is_archived_readonly && (
            <Link
              to={`/makkal?compose=1&project_id=${p.id}`}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shrink-0 min-h-[44px]"
            >
              <MessageSquarePlus className="w-4 h-4" />
              Raise a Demand in Makkal Arangam
            </Link>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-100 text-xs tabular-nums">
          <div>
            <div className="text-slate-500">Sanctioned Outlay</div>
            <div className="text-base font-bold text-slate-900">₹{(p.sanctioned_amount_inr / 1e7).toFixed(1)} Cr</div>
          </div>
          <div>
            <div className="text-slate-500">Financial vs Physical</div>
            <div className="text-base font-bold text-slate-900">{p.financial_progress_pct}% / {p.physical_progress_pct}%</div>
          </div>
          <div>
            <div className="text-slate-500">Public Evaluation</div>
            <div className="text-base font-bold text-slate-900 inline-flex items-center gap-1">
              <Star className="w-4 h-4 text-amber-500 fill-amber-500" /> {p.avg_rating}/5 ({p.rating_count})
            </div>
          </div>
          <div>
            <div className="text-slate-500">Citizen Stance</div>
            <div className="text-sm font-bold flex items-center gap-3 mt-0.5">
              <span className="text-emerald-700 inline-flex items-center gap-1"><ThumbsUp className="w-3.5 h-3.5" /> {p.support_count}</span>
              <span className="text-red-700 inline-flex items-center gap-1"><ThumbsDown className="w-3.5 h-3.5" /> {p.oppose_count}</span>
            </div>
          </div>
        </div>

        {/* Dual-Contact Ownership & Assets */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div className="p-3.5 rounded-xl border border-slate-200 space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Accountable Officers (Anti-Rot Position Graph)</div>
            {[p.primary_contact, p.field_contact].filter(Boolean).map((c: any, idx: number) => (
              <div key={c.position_id} className="text-xs flex items-center justify-between gap-2 bg-slate-50 p-2 rounded-lg">
                <div>
                  <span className="text-[10px] font-bold uppercase text-[#0B3D91]">
                    {idx === 0 ? 'Primary Nodal' : 'Field Engineer'}
                  </span>
                  <div className="font-semibold text-slate-900">{c.title_en}</div>
                  <div className="text-slate-600">{c.incumbent_name_en}</div>
                </div>
                <span className="inline-flex items-center gap-1 text-slate-700 font-mono text-[11px]">
                  <Phone className="w-3 h-3" /> {c.cug_mobile || c.office_phone}
                </span>
              </div>
            ))}
          </div>

          <div className="p-3.5 rounded-xl border border-slate-200 space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Linked Physical Assets ({assets.length})</div>
            {assets.length === 0 ? (
              <p className="text-xs text-slate-500">No individual assets registered yet.</p>
            ) : (
              assets.map((a: any) => (
                <div key={a.id} className="text-xs flex items-center justify-between bg-slate-50 p-2 rounded-lg">
                  <div>
                    <div className="font-semibold text-slate-900">{lang === 'ta' ? a.name_ta : a.name_en}</div>
                    <div className="text-[11px] text-slate-500">{a.asset_type}</div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-800 font-semibold text-[10px]">
                    {a.condition_status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Unified Project Feedback Thread (Cross-Platform Linking) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <h2 className="font-bold text-slate-900 text-base">
              Unified Project Thread (Vetri Reviews + Linked Makkal Arangam Demands + ATRs)
            </h2>

            {/* Linked Makkal Demands */}
            {unified_thread.linked_makkal_demands.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase text-amber-800">Linked Makkal Arangam Demands</div>
                {unified_thread.linked_makkal_demands.map((d: any) => (
                  <Link
                    key={d.id}
                    to={`/makkal/${d.id}`}
                    className="block p-3 rounded-xl bg-amber-50 border border-amber-200 hover:border-amber-400"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-bold text-amber-950">{d.tracking_id}</span>
                      <span className="font-bold text-amber-900 tabular-nums">{d.signature_count.toLocaleString('en-IN')} signatures</span>
                    </div>
                    <div className="text-sm font-semibold text-slate-900 mt-0.5 inline-flex items-center gap-1">
                      {d.title} <ExternalLink className="w-3.5 h-3.5 text-amber-800" />
                    </div>
                  </Link>
                ))}
              </div>
            )}

            {/* Published ATRs */}
            {unified_thread.published_atrs.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase text-emerald-800">Official Action Taken Reports (ATR)</div>
                {unified_thread.published_atrs.map((a: any) => (
                  <div key={a.id} className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs space-y-1">
                    <div className="flex items-center justify-between font-bold text-emerald-900">
                      <span className="inline-flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> Official ATR ({a.tracking_id})</span>
                      <span>Citizen Check: {a.citizen_verification_status}</span>
                    </div>
                    <p className="text-slate-800">{lang === 'ta' && a.summary_ta ? a.summary_ta : a.summary_en}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Vetri Citizen Evaluations */}
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase text-slate-500">Verified Citizen Evaluations</div>
              {unified_thread.vetri_feedback.map((f: any) => (
                <div key={f.id} className="p-3 rounded-xl border border-slate-200 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className={`font-bold ${f.stance === 'OPPOSE' ? 'text-red-700' : 'text-emerald-700'}`}>
                      {f.stance} {f.rating_overall ? `· ${f.rating_overall}/5 ★` : ''}
                    </span>
                    <span className="text-slate-400">{f.created_at.slice(0, 10)}</span>
                  </div>
                  <p className="text-slate-800">{f.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Citizen Evaluation Form */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 h-fit space-y-3">
          <h2 className="font-bold text-slate-900 text-sm inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#0B3D91]" />
            Evaluate Scheme / Project
          </h2>
          {p.is_archived_readonly ? (
            <p className="text-xs text-slate-500">Evaluation disabled in Archive Mode.</p>
          ) : (
            <form onSubmit={handleFeedback} className="space-y-3">
              <div className="grid grid-cols-3 gap-1.5 text-xs">
                {(['SUPPORT', 'NEUTRAL', 'OPPOSE'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStance(s)}
                    className={`py-2 rounded-lg font-semibold border ${
                      stance === s ? 'bg-[#0B3D91] text-white border-[#0B3D91]' : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Service Rating (1–5 ★)</label>
                <select
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>{n} Star{n > 1 ? 's' : ''}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Reasoned Feedback (EN / தமிழ் · Art. 19 Protected)
                </label>
                <textarea
                  required
                  rows={4}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Share field observations, delays, or quality feedback..."
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-xl bg-[#0B3D91] hover:bg-blue-900 text-white text-xs font-semibold min-h-[44px]"
              >
                {submitting ? 'Moderating & Submitting…' : 'Submit Verified Evaluation'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
