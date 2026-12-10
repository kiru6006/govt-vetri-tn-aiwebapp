import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, ShieldCheck, Sparkles, Send, AlertCircle } from 'lucide-react';
import { api } from '../../services/api/client';
import { useA11yStore, useAuthStore } from '../../store/useAppStore';
import { ScopeBanner } from '../../components/common/RoleGuardsAndBanners';

interface AskTurn {
  role: 'user' | 'assistant';
  text: string;
  provider?: string;
  findings?: string[];
  claims?: { statement: string; source_ids: string[]; verification: string }[];
  unknowns?: string[];
  disclaimer?: string;
  citations?: any[];
  actionCard?: { label: string; route: string } | null;
}

const DEFAULT_PROMPTS_BY_ROLE: Record<string, { label: string; prompt: string }[]> = {
  PUBLIC: [
    { label: 'Water Supply Status (Madurai)', prompt: 'Madurai North Sellur overhead tank water supply status and active petitions to endorse' },
    { label: 'Tanglish Issue Help', prompt: 'enga oorla road romba mosama irukku, Avinashi drain petition irukka?' },
    { label: '10K & 5L Petition Rules', prompt: 'Explain G.O.(Ms) No. 31 rules for 10,000 Government consideration and 5,00,000 Legislative Assembly 1-day discussion' },
    { label: 'Urban PHC Timings', prompt: 'Chennai Urban 24x7 PHC diagnostic upgrade status and published ATR' },
    { label: 'தமிழ் குடிநீர் உதவி', prompt: 'மதுரை வடக்கு கூட்டுக் குடிநீர் திட்டம் நிலை மற்றும் மக்கள் அரங்கம் கோரிக்கை விவரம்' },
  ],
  DISTRICT_COLLECTOR: [
    { label: 'My District Critical Gaps', prompt: 'Summarize top critical governance gaps and overdue items in my district scope' },
    { label: 'Budget vs Rating Divergence', prompt: 'Which projects in my district show financial expenditure ahead of physical progress with low citizen ratings?' },
    { label: 'Disputed / Reopened ATRs', prompt: 'List disputed or reopened ATRs in my district requiring field verification before closure' },
    { label: 'Active G.O. Norms (Water)', prompt: 'Cite active Government Orders governing OHT commissioning timelines and water quality checks' },
  ],
  NODAL_OFFICER: [
    { label: 'Department Action Queue', prompt: 'Show high-priority citizen demands and root-cause clusters assigned to my department' },
    { label: 'Draft Neutral ATR Guidance', prompt: 'How should I structure a neutral bilingual ATR citing active G.O.s for Sellur OHT?' },
    { label: 'Co-Owner Dept Blockers', prompt: 'Identify inter-departmental clearance blockers delaying projects in my department' },
  ],
  EXECUTIVE_VIEWER: [
    { label: 'Statewide Root-Cause Clusters', prompt: 'Show statewide root-cause clusters collapsing duplicate Makkal Arangam demands into single blockers' },
    { label: 'Petitions Near 10K / 5L', prompt: 'Which petitions are nearing or past 10,000 and 5,00,000 verified signatures?' },
    { label: 'Cross-Dept Escalations', prompt: 'Summarize open cross-departmental blockers requiring Secretary or CMO intervention' },
    { label: 'Data Source Freshness', prompt: 'Which departmental data feeds are delayed or failing and require data-steward follow-up?' },
  ],
  LA_SECRETARIAT: [
    { label: '5-Lakh Assembly Dockets', prompt: 'Summarize petitions eligible for 1-Day Legislative Assembly discussion under G.O.(Ms) No. 31' },
    { label: 'Procedural Examination Checklist', prompt: 'What verification and active G.O. references accompany a 5-lakh signature petition docket?' },
  ],
};

export const AskVetriAIPage: React.FC = () => {
  const { user } = useAuthStore();
  const { lang } = useA11yStore();
  const navigate = useNavigate();

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [turns, setTurns] = useState<AskTurn[]>([]);

  const roleKey = user?.role && DEFAULT_PROMPTS_BY_ROLE[user.role] ? user.role : (user?.is_official ? 'EXECUTIVE_VIEWER' : 'PUBLIC');
  const prompts = DEFAULT_PROMPTS_BY_ROLE[roleKey];

  const handleAsk = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed) return;
    setTurns((prev) => [...prev, { role: 'user', text: trimmed }]);
    setInput('');
    setLoading(true);
    try {
      const res = await api.copilotChat({
        message: trimmed,
        language: lang,
        current_route: '/ask-ai',
      });
      setTurns((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: res.reply,
          provider: res.provider_used || 'deterministic',
          findings: res.findings || [],
          claims: res.claims || [],
          unknowns: res.unknowns || [],
          disclaimer: res.model_disclaimer,
          citations: res.citations || [],
          actionCard: res.action_card || null,
        },
      ]);
    } catch (e: any) {
      setTurns((prev) => [...prev, { role: 'assistant', text: `Error: ${e.message}` }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {user?.is_official && <ScopeBanner />}

      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold text-slate-900 inline-flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-500" />
              Ask Vetri AI — Role-Aware Civic Problem-Solver
            </h1>
            <p className="text-xs text-slate-600 mt-0.5">
              Grounded strictly in Active Government Orders &amp; your authorized role scope ({user?.role || 'PUBLIC'}). Bilingual EN / தமிழ் / Tanglish · Prompt-Injection Guarded.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-[#0B3D91] border border-blue-200">
            <ShieldCheck className="w-3.5 h-3.5" /> Active-Only G.O. RAG · Zero Unverified Claims
          </span>
        </div>

        {/* Default Role-Aware Quick Prompts */}
        <div className="space-y-2 pt-1">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Default Prompts for {user?.role || 'Citizens'} (Click to Run)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {prompts.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => handleAsk(p.prompt)}
                className="text-left p-3 rounded-xl border border-slate-200 bg-slate-50 hover:border-[#0B3D91] hover:bg-blue-50/40 transition"
              >
                <div className="text-xs font-bold text-[#0B3D91]">{p.label}</div>
                <div className="text-[11px] text-slate-600 mt-0.5 line-clamp-2">{p.prompt}</div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Conversation Thread */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 min-h-[280px]" aria-live="polite">
        {turns.length === 0 ? (
          <div className="text-center py-10 text-xs text-slate-500 space-y-1">
            <Sparkles className="w-7 h-7 text-amber-500 mx-auto mb-2" />
            <div className="font-semibold text-slate-700">Select any default prompt above or ask your own question below.</div>
            <div>Every response lists grounded claims, active G.O. citations, unknowns, and a direct next-action link.</div>
          </div>
        ) : (
          turns.map((turn, idx) => (
            <div
              key={idx}
              className={`rounded-2xl p-4 text-xs space-y-2.5 ${
                turn.role === 'user'
                  ? 'bg-[#0B3D91] text-white ml-8 sm:ml-24'
                  : 'bg-slate-50 border border-slate-200 text-slate-800 mr-0 sm:mr-12'
              }`}
            >
              <div className="flex items-center justify-between text-[10px] opacity-80 font-semibold uppercase">
                <span>{turn.role === 'user' ? 'Your Query' : 'Ask Vetri AI'}</span>
                {turn.provider && <span>Engine: {turn.provider}</span>}
              </div>
              <p className="text-sm leading-relaxed">{turn.text}</p>

              {turn.findings && turn.findings.length > 0 && (
                <div className="space-y-1">
                  <div className="text-[10px] font-bold uppercase text-amber-900">Grounded Findings</div>
                  {turn.findings.map((f, i) => (
                    <div key={i} className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-[#92400E] text-xs">
                      {f}
                    </div>
                  ))}
                </div>
              )}

              {turn.unknowns && turn.unknowns.length > 0 && (
                <div className="p-2 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 inline-flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{turn.unknowns.join(' ')}</span>
                </div>
              )}

              {turn.citations && turn.citations.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {turn.citations.map((c: any) => (
                    <span
                      key={c.go_id}
                      className="inline-flex items-center gap-1 text-[11px] px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[#0B3D91] font-semibold"
                    >
                      <BookOpen className="w-3 h-3" /> {c.go_number}
                    </span>
                  ))}
                </div>
              )}

              {turn.actionCard && (
                <div>
                  <button
                    type="button"
                    onClick={() => navigate(turn.actionCard!.route)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B3D91] hover:bg-blue-900 text-white text-xs font-semibold"
                  >
                    {turn.actionCard.label}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {turn.disclaimer && (
                <div className="text-[10px] text-slate-500 border-t border-slate-200 pt-1.5">{turn.disclaimer}</div>
              )}
            </div>
          ))
        )}
        {loading && <div className="text-xs text-slate-500">Analyzing scoped records &amp; active G.O.s…</div>}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAsk(input);
          }}
          className="pt-3 border-t border-slate-100 flex gap-2"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Vetri AI in English, தமிழ், or Tanglish..."
            className="flex-1 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 rounded-xl bg-[#0B3D91] hover:bg-blue-900 text-white text-sm font-semibold inline-flex items-center gap-1.5 min-h-[44px]"
          >
            <Send className="w-4 h-4" /> Ask
          </button>
        </form>
      </div>
    </div>
  );
};
