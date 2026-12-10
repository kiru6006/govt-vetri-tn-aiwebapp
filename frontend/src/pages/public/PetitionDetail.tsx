import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Link2, RotateCcw, ThumbsUp } from 'lucide-react';
import { api } from '../../services/api/client';
import { useA11yStore, useAuthStore, useCopilotStore, useToastStore } from '../../store/useAppStore';
import { SignatureMilestoneBar } from '../../components/makkal/SignatureMilestoneBar';

export const PetitionDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { lang } = useA11yStore();
  const { user, setAuthModalOpen } = useAuthStore();
  const { push } = useToastStore();
  const { setContext } = useCopilotStore();
  const qc = useQueryClient();

  const [commentBody, setCommentBody] = useState('');
  const [disputeReason, setDisputeReason] = useState('');

  useEffect(() => {
    setContext('DEMAND', id || null);
    return () => setContext(null, null);
  }, [id, setContext]);

  const { data, isLoading } = useQuery({
    queryKey: ['demand', id],
    queryFn: () => api.getDemandDetail(id!),
    enabled: Boolean(id),
  });

  if (isLoading || !data) return <div className="text-sm text-slate-500">Loading petition details…</div>;
  const { demand: d, atrs, history, comments, escalations } = data;

  const handleSign = async () => {
    if (!user) return setAuthModalOpen(true);
    try {
      const res = await api.signDemand(d.id);
      qc.invalidateQueries({ queryKey: ['demand', id] });
      push(
        res.milestone_triggered
          ? `Milestone Reached: ${res.milestone_triggered}!`
          : `Verified signature recorded (${res.signature_count.toLocaleString('en-IN')})`,
        'success'
      );
    } catch (e: any) {
      push(e.message, 'error');
    }
  };

  const handleVerifyAtr = async (status: 'CONFIRMED' | 'DISPUTED') => {
    if (!user) return setAuthModalOpen(true);
    try {
      await api.verifyAtr(d.id, status, disputeReason || undefined);
      qc.invalidateQueries({ queryKey: ['demand', id] });
      push(status === 'CONFIRMED' ? 'Resolution confirmed & closed.' : 'Closure disputed — demand reopened & gap flagged.', 'info');
    } catch (e: any) {
      push(e.message, 'error');
    }
  };

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return setAuthModalOpen(true);
    try {
      const res = await api.commentDemand(d.id, commentBody);
      setCommentBody('');
      qc.invalidateQueries({ queryKey: ['demand', id] });
      push(`Comment ${res.moderation_status}: ${res.art19_note}`, 'success');
    } catch (err: any) {
      push(err.message, 'error');
    }
  };

  const steps = ['Received', 'Assigned & Reviewing', 'Action Taken / ATR', 'Verified & Closed'];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <Link to="/makkal" className="text-[#0B3D91] font-semibold hover:underline">← Back to Makkal Arangam</Link>
        {user?.is_official && (
          <Link
            to={`/official/dossier/DEMAND/${d.id}`}
            className="px-3 py-1.5 rounded-lg bg-slate-900 text-amber-300 font-semibold"
          >
            Open 5-Q Official Dossier →
          </Link>
        )}
      </div>

      {/* Main Petition Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-mono font-bold text-slate-600">{d.tracking_id}</span>
          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">{d.district_name_en}</span>
          <span className="px-2 py-0.5 rounded bg-blue-50 text-[#0B3D91] font-semibold">{d.department_name_en}</span>
          <span className="text-slate-500">By {d.author_display}</span>
        </div>

        <h1 className="text-xl font-bold text-slate-900">{d.title}</h1>
        <p className="text-sm text-slate-700 leading-relaxed">{d.body}</p>
        {d.desired_outcome && (
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
            <strong className="text-slate-800">Desired Outcome:</strong> {d.desired_outcome}
          </div>
        )}

        {d.linked_project_id && (
          <Link
            to={`/vetri/${d.linked_project_id}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B3D91] bg-blue-50 border border-blue-200 px-3 py-1.5 rounded-lg"
          >
            <Link2 className="w-4 h-4" />
            Linked Vetri TN Project: {d.linked_project_title_en} ({d.linked_project_id})
          </Link>
        )}

        {/* 4-Stage Citizen Breadcrumb */}
        <div className="grid grid-cols-4 gap-2 pt-2">
          {steps.map((label, i) => {
            const active = i + 1 <= d.citizen_stage.step;
            return (
              <div
                key={label}
                className={`p-2 rounded-lg border text-center text-[11px] font-semibold ${
                  active ? 'bg-[#0B3D91] text-white border-[#0B3D91]' : 'bg-slate-50 text-slate-400 border-slate-200'
                }`}
              >
                {i + 1}. {label}
              </div>
            );
          })}
        </div>

        <SignatureMilestoneBar count={d.signature_count} tier={d.escalation_tier} />

        <button
          type="button"
          disabled={d.has_signed}
          onClick={handleSign}
          className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold min-h-[44px] ${
            d.has_signed
              ? 'bg-emerald-100 text-emerald-900'
              : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
          }`}
        >
          {d.has_signed ? <CheckCircle2 className="w-4 h-4" /> : <ThumbsUp className="w-4 h-4" />}
          {d.has_signed ? 'Endorsed with Verified Identity' : 'Endorse / Sign Petition'}
        </button>
      </div>

      {/* Official Action Taken Reports (ATR) + Citizen Verification Loop */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <h2 className="font-bold text-slate-900 text-base">Official Action Taken Reports (ATR)</h2>
        {atrs.length === 0 ? (
          <p className="text-xs text-slate-500">No official ATR published yet. Assigned to {d.department_name_en}.</p>
        ) : (
          atrs.map((a: any) => (
            <div key={a.id} className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-emerald-950">
                <span>Published {a.published_at.slice(0, 10)} {a.ai_draft_assisted ? '· AI-Assisted Draft (Officer Approved)' : ''}</span>
                <span className="px-2 py-0.5 rounded bg-white border border-emerald-300">
                  Citizen Verification: {a.citizen_verification_status}
                </span>
              </div>
              <p className="text-slate-900 text-sm">{lang === 'ta' && a.summary_ta ? a.summary_ta : a.summary_en}</p>
              {a.evidence_summary && <div className="text-slate-600">Evidence: {a.evidence_summary}</div>}
              {a.citizen_dispute_reason && (
                <div className="p-2 rounded bg-amber-100 text-amber-950 font-medium">
                  Dispute Reason: {a.citizen_dispute_reason}
                </div>
              )}

              {a.citizen_verification_status === 'PENDING' && (
                <div className="pt-2 border-t border-emerald-200 flex flex-col sm:flex-row gap-2">
                  <button
                    type="button"
                    onClick={() => handleVerifyAtr('CONFIRMED')}
                    className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white font-semibold"
                  >
                    Confirm Resolved &amp; Close
                  </button>
                  <input
                    value={disputeReason}
                    onChange={(e) => setDisputeReason(e.target.value)}
                    placeholder="If unresolved, enter reason to dispute & reopen..."
                    className="flex-1 border border-emerald-300 rounded-lg px-2.5 py-1.5 bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => handleVerifyAtr('DISPUTED')}
                    className="px-3 py-1.5 rounded-lg bg-red-700 text-white font-semibold inline-flex items-center gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Dispute &amp; Reopen
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Escalation & Status Audit Trail + Public Discussion */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <h2 className="font-bold text-slate-900 text-sm">Status &amp; Escalation Audit Trail</h2>
          {escalations.map((e: any) => (
            <div key={e.id} className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs">
              <div className="font-bold text-amber-950">{e.escalation_type} ({e.signature_snapshot?.toLocaleString('en-IN')} sigs)</div>
              <div className="text-slate-700">{e.notes}</div>
            </div>
          ))}
          <div className="space-y-2">
            {history.map((h: any) => (
              <div key={h.id} className="text-xs border-l-2 border-[#0B3D91] pl-3 py-0.5">
                <div className="font-semibold text-slate-800">{h.from_status} → {h.to_status}</div>
                <div className="text-slate-600">{h.remarks}</div>
                <div className="text-[10px] text-slate-400">{h.changed_at.slice(0, 16)}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <h2 className="font-bold text-slate-900 text-sm">Moderated Public Discussion ({comments.length})</h2>
          <form onSubmit={handleComment} className="flex gap-2">
            <input
              required
              value={commentBody}
              onChange={(e) => setCommentBody(e.target.value)}
              placeholder="Add constructive input (EN / தமிழ்)..."
              className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-xs"
            />
            <button type="submit" className="px-3.5 py-2 rounded-lg bg-[#0B3D91] text-white text-xs font-semibold">
              Post
            </button>
          </form>
          <div className="space-y-2">
            {comments.map((c: any) => (
              <div key={c.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                <p className="text-slate-800">{c.body}</p>
                <div className="text-[10px] text-slate-400 mt-1">{c.created_at.slice(0, 16)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
