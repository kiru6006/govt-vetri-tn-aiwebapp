import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ShieldCheck, FileText, Clock } from 'lucide-react';
import { api } from '../../services/api/client';
import { useAuthStore, useToastStore } from '../../store/useAppStore';

export const PrivacyRightsPage: React.FC = () => {
  const { user, setAuthModalOpen } = useAuthStore();
  const { push } = useToastStore();
  const qc = useQueryClient();

  const [reqType, setReqType] = useState<'ACCESS' | 'CORRECTION' | 'ERASURE' | 'GRIEVANCE'>('ACCESS');
  const [desc, setDesc] = useState('');

  const { data: officer } = useQuery({ queryKey: ['grievance-officer'], queryFn: api.getGrievanceOfficer });
  const { data: requests = [] } = useQuery({
    queryKey: ['dpdp-requests', user?.id],
    queryFn: api.listDpdpRequests,
    enabled: Boolean(user),
  });
  const { data: activity = [] } = useQuery({
    queryKey: ['user-activity', user?.id],
    queryFn: api.getUserActivity,
    enabled: Boolean(user),
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return setAuthModalOpen(true);
    try {
      const res = await api.createDpdpRequest({ request_type: reqType, description: desc });
      setDesc('');
      qc.invalidateQueries({ queryKey: ['dpdp-requests'] });
      push(`DPDP Request ${res.id} logged (30-day statutory SLA).`, 'success');
    } catch (err: any) {
      push(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 inline-flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#0B3D91]" />
          DPDP Act 2023 — Citizen Data Principal Rights &amp; Privacy Desk
        </h1>
        <p className="text-xs text-slate-600 mt-0.5">
          Exercise statutory rights to access, correct, or erase personal data, or raise a privacy grievance. Raw Aadhaar numbers are never stored.
        </p>
      </div>

      {officer && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-xs space-y-1">
          <div className="font-bold text-[#0B3D91]">Designated Data Protection &amp; Grievance Officer</div>
          <div className="text-slate-800">{officer.name}</div>
          <div className="text-slate-600">Email: <strong>{officer.email}</strong> · Phone: <strong>{officer.phone}</strong></div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <h2 className="font-bold text-sm text-slate-900">Submit Data Principal Request</h2>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Request Type</label>
            <select
              value={reqType}
              onChange={(e) => setReqType(e.target.value as any)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white"
            >
              <option value="ACCESS">Access My Stored Data Summary</option>
              <option value="CORRECTION">Request Data Correction</option>
              <option value="ERASURE">Request Account / Data Erasure</option>
              <option value="GRIEVANCE">Privacy / Consent Grievance</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Details *</label>
            <textarea
              required
              rows={4}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Describe the data record, correction needed, or privacy concern..."
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
            />
          </div>
          <button type="submit" className="px-4 py-2.5 rounded-xl bg-[#0B3D91] text-white text-xs font-semibold min-h-[44px]">
            Submit DPDP Request
          </button>
        </form>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <h2 className="font-bold text-sm text-slate-900 inline-flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-[#0B3D91]" /> Your DPDP Requests ({requests.length})
          </h2>
          {requests.length === 0 ? (
            <p className="text-xs text-slate-500">No requests submitted yet.</p>
          ) : (
            <div className="space-y-2">
              {requests.map((r: any) => (
                <div key={r.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                  <div className="flex justify-between font-bold">
                    <span className="text-[#0B3D91]">{r.id} · {r.request_type}</span>
                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-[#166534]">{r.status}</span>
                  </div>
                  <p className="text-slate-700">{r.description}</p>
                  <div className="text-[11px] text-slate-500 inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" /> Due: {r.due_date?.slice(0, 10)}
                  </div>
                </div>
              ))}
            </div>
          )}

          {activity.length > 0 && (
            <div className="pt-3 border-t border-slate-100 space-y-1.5">
              <div className="text-xs font-bold text-slate-700">Recent Account Audit Activity</div>
              {activity.slice(0, 5).map((a: any) => (
                <div key={a.id} className="text-[11px] text-slate-600 flex justify-between">
                  <span>{a.action} ({a.entity_type})</span>
                  <span className="font-mono">{a.created_at?.slice(0, 16)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
