import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuthStore } from '../../store/useAppStore';
import { getLandingRoute } from '../../auth/policy';

export const ForbiddenPage: React.FC = () => {
  const { user } = useAuthStore();
  const home = getLandingRoute(user?.role);

  return (
    <div className="max-w-lg mx-auto bg-white rounded-2xl border border-red-200 p-8 text-center space-y-3 mt-8">
      <ShieldAlert className="w-10 h-10 text-red-700 mx-auto" />
      <h1 className="text-lg font-bold text-slate-900">Access Restricted (403 Forbidden)</h1>
      <p className="text-xs text-slate-600">
        Your active role (<strong>{user?.role || 'ANONYMOUS'}</strong>) does not have capability permission for this workspace or out-of-scope record.
      </p>
      <Link
        to={home}
        className="inline-block mt-2 px-4 py-2 rounded-xl bg-[#0B3D91] text-white text-xs font-semibold"
      >
        Return to Your Authorized Workspace
      </Link>
    </div>
  );
};
