import React from 'react';
import { Award, Landmark } from 'lucide-react';

interface Props {
  count: number;
  tier: string;
}

export const SignatureMilestoneBar: React.FC<Props> = ({ count, tier }) => {
  const tier1Pct = Math.min(100, Math.round((count / 10000) * 100));
  const tier2Pct = Math.min(100, Math.round((count / 500000) * 100));

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-bold text-slate-900 tabular-nums">
          {count.toLocaleString('en-IN')} Verified Signatures
        </span>
        {tier === 'TIER_2_5L_ASSEMBLY' ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-semibold border border-emerald-300">
            <Landmark className="w-3.5 h-3.5" />
            Escalated to Legislative Assembly (1-Day Discussion)
          </span>
        ) : tier === 'TIER_1_10K_GOVT' ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 font-semibold border border-amber-300">
            <Award className="w-3.5 h-3.5" />
            Taken Up for Government Consideration (10K+ Reached)
          </span>
        ) : (
          <span className="text-slate-500 tabular-nums">
            {(10000 - count).toLocaleString('en-IN')} more for 10K Govt Consideration
          </span>
        )}
      </div>

      {/* Tier 1 Bar (10,000) */}
      <div className="space-y-1">
        <div className="flex justify-between text-[11px] text-slate-600">
          <span>Tier 1: 10,000 (Govt Consideration)</span>
          <span className="font-semibold tabular-nums">{tier1Pct}%</span>
        </div>
        <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
          <div
            className={`h-full transition-all ${tier1Pct >= 100 ? 'bg-emerald-600' : 'bg-[#0B3D91]'}`}
            style={{ width: `${tier1Pct}%` }}
          />
        </div>
      </div>

      {/* Tier 2 Bar (5,00,000) */}
      <div className="space-y-1">
        <div className="flex justify-between text-[11px] text-slate-600">
          <span>Tier 2: 5,00,000 (Legislative Assembly 1-Day Debate)</span>
          <span className="font-semibold tabular-nums">{tier2Pct}%</span>
        </div>
        <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
          <div
            className={`h-full transition-all ${tier2Pct >= 100 ? 'bg-amber-600' : 'bg-amber-500'}`}
            style={{ width: `${Math.max(tier2Pct, count > 0 ? 2 : 0)}%` }}
          />
        </div>
      </div>
    </div>
  );
};
