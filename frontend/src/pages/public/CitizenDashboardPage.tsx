import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bell, ShieldCheck, UserCheck } from 'lucide-react';
import { api } from '../../services/api/client';
import { useAuthStore, useToastStore } from '../../store/useAppStore';

export const CitizenDashboardPage: React.FC = () => {
  const { user, setAuthModalOpen } = useAuthStore();
  const { push } = useToastStore();

  const { data: dash } = useQuery({
    queryKey: ['citizen-dashboard', user?.id],
    queryFn: api.getCitizenDashboard,
    enabled: Boolean(user),
  });
  const { data: prefs } = useQuery({
    queryKey: ['notif-prefs', user?.id],
    queryFn: api.getNotifPrefs,
    enabled: Boolean(user),
  });

  const [inApp, setInApp] = useState(true);
  const [sms, setSms] = useState(true);
  const [email, setEmail] = useState(false);
  const [whatsapp, setWhatsapp] = useState(false);

  useEffect(() => {
    if (prefs) {
      setInApp(prefs.in_app);
      setSms(prefs.sms);
      setEmail(prefs.email);
      setWhatsapp(prefs.whatsapp);
    }
  }, [prefs]);

  if (!user) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center space-y-3">
        <UserCheck className="w-8 h-8 text-[#0B3D91] mx-auto" />
        <h1 className="font-bold text-slate-900">Sign in to view your Citizen Dashboard</h1>
        <button type="button" onClick={() => setAuthModalOpen(true)} className="px-4 py-2 rounded-xl bg-[#0B3D91] text-white text-xs font-semibold">
          Citizen Sign In
        </button>
      </div>
    );
  }

  const savePrefs = async () => {
    try {
      await api.updateNotifPrefs({ in_app: inApp, sms, email, whatsapp });
      push('Notification preferences saved.', 'success');
    } catch (e: any) {
      push(e.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-slate-900">My Citizen Dashboard &amp; Preferences</h1>
          <p className="text-xs text-slate-600">{user.full_name} · {user.role}</p>
        </div>
        <Link to="/privacy-rights" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 text-[#0B3D91] text-xs font-semibold border border-blue-200">
          <ShieldCheck className="w-3.5 h-3.5" /> DPDP Privacy Rights
        </Link>
      </div>

      {dash && (
        <div className="grid grid-cols-3 gap-3 text-xs">
          <div className="bg-white rounded-xl border border-slate-200 p-4"><div className="text-slate-500">Submitted Demands</div><div className="text-2xl font-bold">{dash.counts.submitted}</div></div>
          <div className="bg-white rounded-xl border border-slate-200 p-4"><div className="text-slate-500">Endorsed Petitions</div><div className="text-2xl font-bold">{dash.counts.endorsed}</div></div>
          <div className="bg-white rounded-xl border border-slate-200 p-4"><div className="text-slate-500">Unread Alerts</div><div className="text-2xl font-bold">{dash.counts.unread_notifications}</div></div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2.5">
          <h2 className="font-bold text-sm text-slate-900">My Submitted Demands</h2>
          {(dash?.my_demands || []).length === 0 ? (
            <p className="text-xs text-slate-500">No demands submitted yet.</p>
          ) : (
            dash.my_demands.map((d: any) => (
              <Link key={d.id} to={`/makkal/${d.id}`} className="block p-3 rounded-xl bg-slate-50 border border-slate-200 hover:border-[#0B3D91] text-xs">
                <div className="font-mono font-bold text-[#0B3D91]">{d.tracking_id} · {d.lifecycle_status}</div>
                <div className="font-semibold text-slate-900 mt-0.5">{d.title}</div>
              </Link>
            ))
          )}
        </section>

        <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 text-xs">
          <h2 className="font-bold text-sm text-slate-900 inline-flex items-center gap-1.5">
            <Bell className="w-4 h-4 text-[#0B3D91]" /> Notification Channel Preferences
          </h2>
          <label className="flex items-center gap-2"><input type="checkbox" checked={inApp} onChange={(e) => setInApp(e.target.checked)} /> In-App Status &amp; ATR Alerts</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={sms} onChange={(e) => setSms(e.target.checked)} /> SMS Alerts (TRAI DLT Registered Templates)</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={email} onChange={(e) => setEmail(e.target.checked)} /> Email Summaries (Feature-Flagged)</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={whatsapp} onChange={(e) => setWhatsapp(e.target.checked)} /> WhatsApp Alerts (Pending GoTN Approval)</label>
          <button type="button" onClick={savePrefs} className="px-4 py-2 rounded-lg bg-[#0B3D91] text-white font-semibold">
            Save Preferences
          </button>
        </section>
      </div>
    </div>
  );
};
