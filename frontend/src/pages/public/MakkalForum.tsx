import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  CheckCircle2,
  Link2,
  MessageSquarePlus,
  Mic,
  Sparkles,
  ThumbsUp,
  X,
} from 'lucide-react';
import { api } from '../../services/api/client';
import { useAuthStore, useToastStore } from '../../store/useAppStore';
import { SignatureMilestoneBar } from '../../components/makkal/SignatureMilestoneBar';

export const MakkalForum: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { user, setAuthModalOpen } = useAuthStore();
  const { push } = useToastStore();

  const [composeOpen, setComposeOpen] = useState(searchParams.get('compose') === '1');
  const [sort, setSort] = useState('signatures');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [desiredOutcome, setDesiredOutcome] = useState('');
  const [category, setCategory] = useState(searchParams.get('category') || 'Drinking Water');
  const [districtId, setDistrictId] = useState('TN-MDU');
  const [linkedProjectId, setLinkedProjectId] = useState(searchParams.get('project_id') || '');
  const [projSearch, setProjSearch] = useState('');
  const [pseudo, setPseudo] = useState(false);
  const [consent, setConsent] = useState(true);
  const [voiceDraft, setVoiceDraft] = useState('');
  const [similarMatches, setSimilarMatches] = useState<any[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const { data: districts = [] } = useQuery({ queryKey: ['districts'], queryFn: api.getDistricts });
  const { data: demands = [] } = useQuery({
    queryKey: ['demands', sort],
    queryFn: () => api.getDemands({ sort }),
  });
  const { data: linkableProjects = [] } = useQuery({
    queryKey: ['linkable-projects', projSearch],
    queryFn: () => api.searchLinkableProjects(projSearch),
    enabled: composeOpen,
  });

  // Compose-time semantic deduplication
  useEffect(() => {
    if (!composeOpen || (title.length < 8 && body.length < 12)) {
      setSimilarMatches([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await api.findSimilarDemands({
          title,
          body,
          district_id: districtId,
          linked_project_id: linkedProjectId || undefined,
        });
        setSimilarMatches(res.matches || []);
      } catch {
        // ignore
      }
    }, 450);
    return () => clearTimeout(timer);
  }, [composeOpen, title, body, districtId, linkedProjectId]);

  const handleNormalizeVoice = async () => {
    if (!voiceDraft.trim()) return;
    try {
      const res = await api.normalizeVoice(voiceDraft, districtId);
      setTitle(res.suggested_title);
      setBody(res.suggested_body);
      setDesiredOutcome(res.suggested_desired_outcome);
      setCategory(res.suggested_category);
      if (res.suggested_project_id) setLinkedProjectId(res.suggested_project_id);
      push(`AI normalized (${res.detected_language}) & auto-matched project!`, 'success');
    } catch (e: any) {
      push(e.message, 'error');
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.createDemand({
        title,
        body,
        desired_outcome: desiredOutcome,
        category,
        district_id: districtId,
        linked_project_id: linkedProjectId || null,
        is_pseudonymous_public: pseudo,
        consent_granted: consent,
      });
      qc.invalidateQueries({ queryKey: ['demands'] });
      setComposeOpen(false);
      setSearchParams({});
      push(
        `Submitted (${res.demand.tracking_id}) — AI Moderation: ${res.moderation.decision}`,
        res.moderation.decision === 'AUTO_APPROVED' ? 'success' : 'warning'
      );
      if (res.moderation.decision === 'AUTO_APPROVED') {
        navigate(`/makkal/${res.demand.id}`);
      }
    } catch (err: any) {
      push(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSign = async (demandId: string) => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    try {
      const res = await api.signDemand(demandId);
      qc.invalidateQueries({ queryKey: ['demands'] });
      qc.invalidateQueries({ queryKey: ['notifications'] });
      if (res.milestone_triggered === 'TIER_2_5L_ASSEMBLY') {
        push('5,00,000 Milestone Reached! Escalated to Legislative Assembly 1-Day Discussion!', 'success');
      } else if (res.milestone_triggered === 'TIER_1_10K_GOVT') {
        push('10,000 Milestone Reached! Taken Up for Formal Government Consideration!', 'success');
      } else {
        push(`Verified signature recorded! Total: ${res.signature_count.toLocaleString('en-IN')}`, 'success');
      }
    } catch (e: any) {
      push(e.message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Makkal Arangam (People’s Forum)</h1>
          <p className="text-xs text-slate-600">
            Direct citizen demands &amp; petitions · 10,000 Signatures → Govt Consideration · 5,00,000 → Assembly 1-Day Debate
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white"
          >
            <option value="signatures">Sort: Most Signatures</option>
            <option value="priority">Sort: AI Priority Score</option>
            <option value="recent">Sort: Most Recent</option>
          </select>
          <button
            type="button"
            onClick={() => setComposeOpen((o) => !o)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B3D91] hover:bg-blue-900 text-white text-xs font-semibold min-h-[42px]"
          >
            <MessageSquarePlus className="w-4 h-4" />
            {composeOpen ? 'Close Composer' : 'Raise New Demand'}
          </button>
        </div>
      </div>

      {/* Compose Drawer */}
      {composeOpen && (
        <div className="bg-white rounded-2xl border-2 border-[#0B3D91] p-5 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900 text-base">Submit Direct Public Demand / Petition</h2>
            <button type="button" onClick={() => setComposeOpen(false)} aria-label="Close composer">
              <X className="w-5 h-5 text-slate-400" />
            </button>
          </div>

          {/* Voice / Tanglish AI Helper */}
          <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 space-y-2">
            <div className="text-xs font-bold text-[#0B3D91] inline-flex items-center gap-1.5">
              <Mic className="w-3.5 h-3.5" />
              Speak or Type in Tanglish / Tamil — AI Auto-Structures &amp; Links Project
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                value={voiceDraft}
                onChange={(e) => setVoiceDraft(e.target.value)}
                placeholder='Try: "enga oorla kudineer thanni varala, sellur tank udane open pannunga"'
                className="flex-1 border border-blue-200 rounded-lg px-3 py-2 text-xs bg-white"
              />
              <button
                type="button"
                onClick={handleNormalizeVoice}
                className="px-3.5 py-2 rounded-lg bg-[#0B3D91] text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" /> AI Normalize
              </button>
            </div>
          </div>

          {/* Live Semantic Deduplication Alert */}
          {similarMatches.length > 0 && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 space-y-2">
              <div className="text-xs font-bold text-amber-950 inline-flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-amber-700" />
                AI Duplicate Guard: Similar Active Demands Found — Endorse Instead of Splitting Signatures!
              </div>
              <div className="space-y-1.5">
                {similarMatches.map((m) => (
                  <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 bg-white p-2 rounded-lg border border-amber-200 text-xs">
                    <div>
                      <span className="font-mono font-bold text-amber-900">{m.tracking_id}</span> · {m.title}
                      <span className="ml-2 text-slate-500">({m.signature_count.toLocaleString('en-IN')} sigs)</span>
                    </div>
                    <Link to={`/makkal/${m.id}`} className="px-2.5 py-1 rounded bg-amber-500 text-slate-950 font-bold">
                      View &amp; Endorse →
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          )}

          <form onSubmit={handleCreate} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">District</label>
                <select
                  value={districtId}
                  onChange={(e) => setDistrictId(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white"
                >
                  {districts.map((d: any) => (
                    <option key={d.id} value={d.id}>{d.name_en} ({d.name_ta})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white"
                >
                  {['Drinking Water', 'Roads & Highways', 'Health', 'Education & Youth', 'Revenue', 'Infrastructure'].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Cross-Platform Linking: Tag Vetri TN Project */}
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <label className="block text-xs font-bold text-slate-800 inline-flex items-center gap-1.5">
                <Link2 className="w-3.5 h-3.5 text-[#0B3D91]" />
                Link to Vetri Tamil Nadu Project (Auto-Inherits Owning Department &amp; Nodal Officer)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  value={projSearch}
                  onChange={(e) => setProjSearch(e.target.value)}
                  placeholder="Filter Vetri TN projects..."
                  className="border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white"
                />
                <select
                  value={linkedProjectId}
                  onChange={(e) => setLinkedProjectId(e.target.value)}
                  className="border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white"
                >
                  <option value="">-- No Linked Project (General Demand) --</option>
                  {linkableProjects.map((p: any) => (
                    <option key={p.id} value={p.id}>
                      {p.id}: {p.title_en} ({p.department_name_en})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Demand / Petition Title *</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Clear, specific civic demand..."
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Description &amp; Evidence *</label>
              <textarea
                required
                rows={3}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Describe location, impact, and timeline..."
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Desired Outcome *</label>
              <input
                required
                value={desiredOutcome}
                onChange={(e) => setDesiredOutcome(e.target.value)}
                placeholder="Concrete action requested from the Government..."
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <div className="flex flex-wrap gap-4 text-xs text-slate-700">
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={pseudo} onChange={(e) => setPseudo(e.target.checked)} />
                Display masked alias publicly (Identity stays verified for Govt)
              </label>
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                DPDP Act 2023 consent for public indexing &amp; ATR notifications
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-[#0B3D91] hover:bg-blue-900 text-white text-sm font-semibold min-h-[44px]"
            >
              {submitting ? 'Running Bilingual AI Moderation…' : 'Publish Demand to Makkal Arangam'}
            </button>
          </form>
        </div>
      )}

      {/* Petition List */}
      <div className="space-y-4">
        {demands.map((d: any) => (
          <div key={d.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono font-bold text-slate-500">{d.tracking_id}</span>
                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">{d.district_name_en}</span>
                <span className="px-2 py-0.5 rounded bg-blue-50 text-[#0B3D91] font-semibold">{d.department_name_en}</span>
                {d.sla_breached && (
                  <span className="px-2 py-0.5 rounded bg-red-100 text-red-800 font-bold">SLA BREACHED</span>
                )}
              </div>
              <span className="text-slate-500 font-medium">
                Stage {d.citizen_stage.step}/4: <strong className="text-slate-800">{d.citizen_stage.label_en}</strong>
              </span>
            </div>

            <Link to={`/makkal/${d.id}`} className="block font-bold text-base text-slate-900 hover:text-[#0B3D91]">
              {d.title}
            </Link>
            <p className="text-xs text-slate-600 line-clamp-2">{d.body}</p>

            {d.linked_project_id && (
              <Link
                to={`/vetri/${d.linked_project_id}`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B3D91] bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-lg hover:bg-blue-100"
              >
                <Link2 className="w-3.5 h-3.5" />
                Linked Vetri TN Project: {d.linked_project_title_en} ({d.linked_project_id})
              </Link>
            )}

            <SignatureMilestoneBar count={d.signature_count} tier={d.escalation_tier} />

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <Link to={`/makkal/${d.id}`} className="text-xs font-semibold text-[#0B3D91] hover:underline">
                View Status Trail &amp; Official ATRs →
              </Link>
              <button
                type="button"
                disabled={d.has_signed || (Boolean(user) && !user?.is_kyc_verified)}
                onClick={() => handleSign(d.id)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold min-h-[40px] ${
                  d.has_signed
                    ? 'bg-emerald-100 text-[#166534] cursor-default'
                    : user && !user.is_kyc_verified
                    ? 'bg-slate-200 text-slate-600 cursor-not-allowed'
                    : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                }`}
              >
                {d.has_signed ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" /> Endorsed (Verified)
                  </>
                ) : user && !user.is_kyc_verified ? (
                  <>e-KYC Required to Endorse</>
                ) : (
                  <>
                    <ThumbsUp className="w-4 h-4" /> Endorse / Sign Petition
                  </>
                )}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
