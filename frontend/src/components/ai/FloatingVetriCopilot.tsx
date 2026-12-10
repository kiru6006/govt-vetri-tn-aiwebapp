import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, Send, Sparkles, X } from 'lucide-react';
import { useA11yStore, useAuthStore, useCopilotStore } from '../../store/useAppStore';
import { api } from '../../services/api/client';

interface Turn {
  role: 'user' | 'assistant';
  text: string;
  findings?: string[];
  citations?: any[];
  actionCard?: { label: string; route: string } | null;
}

export const FloatingVetriCopilot: React.FC = () => {
  const { open, setOpen, entityType, entityId } = useCopilotStore();
  const { user } = useAuthStore();
  const { lang } = useA11yStore();
  const location = useLocation();
  const navigate = useNavigate();

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);

  const isOfficial = Boolean(user?.is_official);

  const quickPrompts = isOfficial
    ? [
        'Show top unresolved governance gaps requiring immediate action',
        'Which projects have budget vs citizen satisfaction divergence?',
        'Cite active G.O. norms for drinking water OHT commissioning',
      ]
    : [
        'Madurai drinking water pipeline status and petitions',
        'Avinashi highway drainage petitions to endorse',
        'What are the 10,000 and 5,00,000 signature rules in G.O. 31?',
      ];

  const sendMessage = async (msgText: string) => {
    const trimmed = msgText.trim();
    if (!trimmed) return;
    setTurns((t) => [...t, { role: 'user', text: trimmed }]);
    setInput('');
    setLoading(true);
    try {
      const res = await api.copilotChat({
        message: trimmed,
        language: lang,
        current_route: location.pathname,
        active_entity_type: entityType,
        active_entity_id: entityId,
      });
      setTurns((t) => [
        ...t,
        {
          role: 'assistant',
          text: res.reply,
          findings: res.findings,
          citations: res.citations,
          actionCard: res.action_card,
        },
      ]);
    } catch (e: any) {
      setTurns((t) => [...t, { role: 'assistant', text: `Error: ${e.message}` }]);
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed bottom-16 lg:bottom-5 right-4 w-[calc(100vw-2rem)] sm:w-[410px] max-h-[78vh] bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 flex flex-col overflow-hidden"
      role="dialog"
      aria-label="Vetri AI Copilot"
    >
      <div className="bg-[#0B3D91] text-white px-4 py-3 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-1.5 font-bold text-sm">
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span>Vetri AI Copilot</span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 font-semibold">
              {isOfficial ? 'Official Co-Pilot' : 'Citizen Helper'}
            </span>
          </div>
          <div className="text-[11px] text-blue-100 mt-0.5">
            Context: {entityId ? `${entityType} ${entityId}` : location.pathname} · Active-Only G.O. RAG
          </div>
        </div>
        <button type="button" onClick={() => setOpen(false)} aria-label="Close Copilot">
          <X className="w-5 h-5 text-blue-100 hover:text-white" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-slate-50" aria-live="polite">
        {turns.length === 0 && (
          <div className="space-y-2">
            <p className="text-xs text-slate-600">
              {isOfficial
                ? 'Ask for root-cause gap briefings, active G.O. citations, or ATR drafting guidance.'
                : 'Ask in English, Tamil, or Tanglish about schemes, project ATRs, or petitions to endorse.'}
            </p>
            <div className="space-y-1.5">
              {quickPrompts.map((qp) => (
                <button
                  key={qp}
                  type="button"
                  onClick={() => sendMessage(qp)}
                  className="w-full text-left text-xs p-2.5 rounded-lg bg-white border border-slate-200 hover:border-[#0B3D91] text-slate-700"
                >
                  {qp}
                </button>
              ))}
            </div>
          </div>
        )}

        {turns.map((turn, idx) => (
          <div
            key={idx}
            className={`rounded-xl p-3 text-xs space-y-2 ${
              turn.role === 'user'
                ? 'bg-[#0B3D91] text-white ml-8'
                : 'bg-white border border-slate-200 text-slate-800 mr-4'
            }`}
          >
            <p className="leading-relaxed">{turn.text}</p>
            {turn.findings && turn.findings.length > 0 && (
              <ul className="space-y-1 border-t border-slate-100 pt-2">
                {turn.findings.map((f, i) => (
                  <li key={i} className="text-[11px] bg-amber-50 border border-amber-200 rounded px-2 py-1 text-amber-950">
                    {f}
                  </li>
                ))}
              </ul>
            )}
            {turn.citations && turn.citations.length > 0 && (
              <div className="flex flex-wrap gap-1 pt-1">
                {turn.citations.map((c: any) => (
                  <span
                    key={c.go_id}
                    className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded bg-blue-50 border border-blue-200 text-[#0B3D91] font-semibold"
                  >
                    <BookOpen className="w-3 h-3" />
                    {c.go_number}
                  </span>
                ))}
              </div>
            )}
            {turn.actionCard && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  navigate(turn.actionCard!.route);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-[#0B3D91] hover:bg-blue-900 px-3 py-1.5 rounded-lg"
              >
                {turn.actionCard.label}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ))}
        {loading && <div className="text-xs text-slate-500 animate-pulse">Analyzing live data &amp; G.O.s…</div>}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="p-2.5 border-t border-slate-200 bg-white flex gap-2"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask in English, தமிழ், or Tanglish..."
          className="flex-1 text-xs border border-slate-300 rounded-lg px-3 py-2"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-3 py-2 rounded-lg bg-[#0B3D91] text-white hover:bg-blue-900 disabled:opacity-50"
          aria-label="Send message"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
