import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  BookOpen,
  Building2,
  Droplets,
  FileCheck2,
  GraduationCap,
  HeartPulse,
  MessageSquarePlus,
  Route,
  Search,
  Sparkles,
} from 'lucide-react';
import { api } from '../../services/api/client';
import { useA11yStore, useCopilotStore } from '../../store/useAppStore';
import { SignatureMilestoneBar } from '../../components/makkal/SignatureMilestoneBar';

const LIFE_ICONS: Record<string, any> = {
  drinking_water: Droplets,
  roads: Route,
  health: HeartPulse,
  education: GraduationCap,
  certificates: FileCheck2,
};

export const HomePortal: React.FC = () => {
  const { lang } = useA11yStore();
  const { setOpen: openCopilot } = useCopilotStore();
  const navigate = useNavigate();
  const [searchQ, setSearchQ] = useState('');

  const { data: home } = useQuery({ queryKey: ['home'], queryFn: api.getHome });
  const { data: projects = [] } = useQuery({ queryKey: ['projects-home'], queryFn: () => api.getProjects({}) });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQ.trim()) navigate(`/vetri?q=${encodeURIComponent(searchQ.trim())}`);
  };

  return (
    <div className="space-y-6">
      {/* Plain-Language & Life-Event Hero (No Department Guesswork) */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="text-xs font-bold uppercase tracking-wider text-[#0B3D91] bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-full">
            G.O.(Ms) No. 31 · Unified GoTN, Vetri Tamil Nadu &amp; Makkal Arangam
          </span>
          <span className="text-xs text-slate-500">
            100% Bilingual (EN / தமிழ்) · AI-Verified · Zero Anonymous Spam
          </span>
        </div>

        <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
          {lang === 'ta'
            ? 'அரசு திட்டங்களை கண்காணியுங்கள், குறைகளை தீர்வுக்கு கொண்டு செல்லுங்கள்'
            : 'Track Public Projects, Highlight Gaps & Escalate Citizen Demands'}
        </h1>
        <p className="text-sm text-slate-600 mt-1.5 max-w-3xl">
          {lang === 'ta'
            ? 'துறை பெயர் தெரிய வேண்டிய அவசியமில்லை — உங்கள் பகுதி பிரச்சனையை தமிழ், ஆங்கிலம் அல்லது தங்க்ளிஷில் தேடுங்கள்.'
            : 'No need to guess which department owns a road, water tank, or school. Search in plain English, Tamil, or Tanglish, link directly to live projects, and build verified citizen momentum.'}
        </p>

        <form onSubmit={handleSearch} className="mt-4 flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              placeholder={
                lang === 'ta'
                  ? 'திட்டம், குடிநீர், சாலை, அரசாணை எண் தேடுங்கள்...'
                  : 'Search projects, schemes, Madurai water tank, Avinashi road, G.O. 31...'
              }
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm bg-slate-50 focus:bg-white"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-[#0B3D91] hover:bg-blue-900 text-white text-sm font-semibold min-h-[44px]"
          >
            Search Directory
          </button>
          <button
            type="button"
            onClick={() => navigate('/ask-ai')}
            className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-semibold inline-flex items-center justify-center gap-1.5 min-h-[44px]"
          >
            <Sparkles className="w-4 h-4" />
            Ask Vetri AI
          </button>
        </form>

        {/* Life-Event Quick Entry */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {(home?.life_events || []).map((ev: any) => {
            const Icon = LIFE_ICONS[ev.id] || Building2;
            return (
              <Link
                key={ev.id}
                to={`/makkal?category=${encodeURIComponent(ev.category)}`}
                className="flex items-center gap-2 p-3 rounded-xl border border-slate-200 hover:border-[#0B3D91] hover:bg-blue-50/50 transition text-xs font-semibold text-slate-800"
              >
                <Icon className="w-4 h-4 text-[#0B3D91] shrink-0" />
                <span className="leading-snug">{lang === 'ta' ? ev.label_ta : ev.label_en}</span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Two Action Lanes: Vetri TN Projects vs Makkal Arangam Petitions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Lane 1: Vetri Tamil Nadu */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bold text-slate-900 text-base">Vetri Tamil Nadu — Live Projects &amp; Ratings</h2>
              <p className="text-xs text-slate-500">Evaluate delivery, inspect ATRs, or link a demand</p>
            </div>
            <Link to="/vetri" className="text-xs font-semibold text-[#0B3D91] hover:underline inline-flex items-center gap-1">
              All Projects <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="space-y-3">
            {projects.slice(0, 3).map((p: any) => (
              <Link
                key={p.id}
                to={`/vetri/${p.id}`}
                className="block p-3.5 rounded-xl border border-slate-200 hover:border-[#0B3D91] transition"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] mb-1">
                  <span className="font-semibold text-[#0B3D91]">{p.district_name_en} · {p.department_name_en}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full font-semibold ${
                      p.status === 'ARCHIVED'
                        ? 'bg-slate-100 text-slate-700'
                        : p.status === 'COMPLETED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-blue-100 text-blue-900'
                    }`}
                  >
                    {p.status}
                  </span>
                </div>
                <div className="font-semibold text-sm text-slate-900">
                  {lang === 'ta' ? p.title_ta : p.title_en}
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-600 tabular-nums">
                  <span>Fin: <strong>{p.financial_progress_pct}%</strong></span>
                  <span>Phy: <strong>{p.physical_progress_pct}%</strong></span>
                  <span>Rating: <strong>{p.avg_rating}/5</strong> ({p.rating_count})</span>
                  <span>Linked Demands: <strong>{p.linked_demands_count}</strong></span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Lane 2: Makkal Arangam Momentum Petitions */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bold text-slate-900 text-base">Makkal Arangam — Petitions Near Milestones</h2>
              <p className="text-xs text-slate-500">10,000 → Govt Consideration · 5,00,000 → Assembly 1-Day Debate</p>
            </div>
            <Link
              to="/makkal?compose=1"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0B3D91] text-white text-xs font-semibold"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" /> Raise Demand
            </Link>
          </div>
          <div className="space-y-3">
            {(home?.momentum_petitions || []).slice(0, 3).map((d: any) => (
              <Link
                key={d.id}
                to={`/makkal/${d.id}`}
                className="block p-3.5 rounded-xl border border-slate-200 hover:border-amber-500 transition space-y-2.5"
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-mono font-semibold text-slate-500">{d.tracking_id}</span>
                  {d.linked_project_id && (
                    <span className="px-2 py-0.5 rounded bg-blue-50 text-[#0B3D91] font-semibold">
                      Linked: {d.linked_project_id}
                    </span>
                  )}
                </div>
                <div className="font-semibold text-sm text-slate-900">{d.title}</div>
                <SignatureMilestoneBar count={d.signature_count} tier={d.escalation_tier} />
              </Link>
            ))}
          </div>
        </section>
      </div>

      {/* Active Government Orders Strip */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-bold text-slate-900 text-base inline-flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#0B3D91]" />
            Active Government Orders (Indexed for Bilingual AI RAG)
          </h2>
          <Link to="/departments" className="text-xs font-semibold text-[#0B3D91] hover:underline">
            Explore KYG Departments →
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {(home?.recent_gos || []).map((g: any) => (
            <div key={g.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50">
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="font-bold text-[#0B3D91]">{g.go_number}</span>
                <span className="text-slate-500 tabular-nums">{g.issued_date}</span>
              </div>
              <div className="text-xs font-medium text-slate-800">
                {lang === 'ta' && g.title_ta ? g.title_ta : g.title_en}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
