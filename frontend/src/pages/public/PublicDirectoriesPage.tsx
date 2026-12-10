import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { BookOpen, Building, FileCheck2, Info } from 'lucide-react';
import { api } from '../../services/api/client';
import { useA11yStore } from '../../store/useAppStore';

export const PublicDirectoriesPage: React.FC = () => {
  const { lang } = useA11yStore();
  const [tab, setTab] = useState<'assets' | 'services' | 'orders' | 'legal'>('services');

  const { data: assets = [] } = useQuery({ queryKey: ['pub-assets'], queryFn: api.getAssets });
  const { data: services = [] } = useQuery({ queryKey: ['pub-services'], queryFn: api.getServices });
  const { data: gos = [] } = useQuery({ queryKey: ['pub-gos'], queryFn: () => api.getGos('') });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Public Directories — e-Services, Assets, G.O.s &amp; Legal</h1>
        <p className="text-xs text-slate-600">GIGW 3.0 &amp; G.O.(Ms) No. 31 open civic repository.</p>
      </div>

      <div className="flex flex-wrap gap-2 text-xs">
        {[
          { id: 'services', label: 'e-Services Directory', icon: FileCheck2 },
          { id: 'assets', label: 'Public Assets', icon: Building },
          { id: 'orders', label: 'Government Orders', icon: BookOpen },
          { id: 'legal', label: 'About / Accessibility / Legal', icon: Info },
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

      {tab === 'services' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {services.map((s: any) => (
            <div key={s.id} className="bg-white rounded-xl border border-slate-200 p-4 text-xs space-y-1">
              <div className="font-bold text-sm text-slate-900">{lang === 'ta' ? s.title_ta : s.title_en}</div>
              <div className="text-slate-500">Dept: {s.department_id} · Category: {s.life_event_category}</div>
              <div className="inline-block mt-1 px-2 py-0.5 rounded bg-amber-100 text-[#92400E] font-semibold">
                {s.sla_label}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'assets' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {assets.map((a: any) => (
            <Link key={a.id} to={`/vetri/${a.project_id}`} className="bg-white rounded-xl border border-slate-200 hover:border-[#0B3D91] p-4 text-xs space-y-1">
              <div className="font-bold text-sm text-slate-900">{lang === 'ta' ? a.name_ta : a.name_en}</div>
              <div className="text-slate-500">{a.asset_type} · Linked Project: {a.project_id} · Condition: <strong>{a.condition_status}</strong></div>
            </Link>
          ))}
        </div>
      )}

      {tab === 'orders' && (
        <div className="space-y-2.5">
          {gos.map((g: any) => (
            <div key={g.id} className="bg-white rounded-xl border border-slate-200 p-4 text-xs space-y-1">
              <div className="flex justify-between font-bold">
                <span className="text-[#0B3D91]">{g.go_number}</span>
                <span className="text-slate-500">{g.issued_date}</span>
              </div>
              <div className="font-semibold text-slate-900">{lang === 'ta' && g.title_ta ? g.title_ta : g.title_en}</div>
              <p className="text-slate-600">{g.summary_en}</p>
            </div>
          ))}
        </div>
      )}

      {tab === 'legal' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 text-xs text-slate-700">
          <div>
            <h2 className="font-bold text-sm text-slate-900">Accessibility Statement (GIGW 3.0 / WCAG 2.1 AA)</h2>
            <p className="mt-1">Built with semantic landmarks, keyboard navigation, font scaling (A-/A/A+), High-Contrast AAA toggle, and Tamil Unicode support. Full STQC audit scheduled pre-go-live.</p>
          </div>
          <div>
            <h2 className="font-bold text-sm text-slate-900">Privacy Policy &amp; Terms of Use (DPDP Act 2023)</h2>
            <p className="mt-1"><em>Pending Government legal text.</em> Raw Aadhaar numbers are never stored; citizen verification uses salted SHA-256 hashes. Exercise your Data Principal rights via the <Link to="/privacy-rights" className="text-[#0B3D91] underline font-semibold">DPDP Privacy Desk</Link>.</p>
          </div>
        </div>
      )}
    </div>
  );
};
