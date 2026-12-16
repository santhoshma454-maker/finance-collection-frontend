import React, { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { orgRoleLabel } from '../utils/roles';
import LanguageSwitcher from '../i18n/LanguageSwitcher';

export default function SelectOrganization() {
  const { user, organizations, selectOrganization, logout, isSuperAdmin } = useAuth();
  const navigate = useNavigate();
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');

  if (!user) return <Navigate to="/login" replace />;

  const choose = async (id) => {
    setBusyId(id);
    setError('');
    try {
      await selectOrganization(id);
      navigate('/dashboard');
    } catch (e) {
      setError(e.response?.data?.message || 'Could not open this organization.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-brand-green-50 via-white to-brand-blue-50 dark:from-gray-900 dark:via-gray-900 dark:to-gray-900 p-4">
      <div className="fixed top-4 right-4 z-50"><LanguageSwitcher /></div>
      <div className="w-full max-w-lg">
        <div className="text-center mb-6">
          <h1 className="text-xl font-bold text-gray-800 dark:text-white">Select Organization</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Signed in as {user.username}. Choose the organization you want to work on.
          </p>
        </div>

        <div className="card space-y-3">
          {error && (
            <div className="bg-red-50 text-red-600 text-sm px-3 py-2 rounded-lg border border-red-100">{error}</div>
          )}

          {organizations.length === 0 && (
            <p className="text-sm text-gray-500 text-center py-4">
              {isSuperAdmin
                ? 'No active organizations yet. Create one from Organization Management.'
                : 'You have not been assigned to any active organization. Contact your administrator.'}
            </p>
          )}

          {organizations.map((o) => (
            <button
              key={o.id}
              onClick={() => choose(o.id)}
              disabled={busyId !== null}
              className="w-full flex items-center gap-3 p-3 rounded-xl border border-gray-200 dark:border-gray-700 hover:border-brand-blue-500 hover:bg-brand-blue-50/50 dark:hover:bg-gray-700 text-left transition-colors"
            >
              {o.logoUrl ? (
                <img src={o.logoUrl} alt="" className="w-10 h-10 rounded-lg object-contain bg-white" />
              ) : (
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-brand-green-500 to-brand-blue-600 text-white flex items-center justify-center font-bold">
                  {o.name?.[0]?.toUpperCase()}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-gray-800 dark:text-white truncate">{o.name}</p>
                {o.orgRole && <p className="text-xs text-gray-400">{orgRoleLabel(o.orgRole)}</p>}
              </div>
              <span className="material-icons text-gray-400">{busyId === o.id ? 'hourglass_empty' : 'chevron_right'}</span>
            </button>
          ))}

          {isSuperAdmin && (
            <button onClick={() => navigate('/super-dashboard')} className="btn-secondary w-full">
              Go to Super Admin console
            </button>
          )}
          <button onClick={() => { logout(); navigate('/login'); }} className="w-full text-sm text-gray-500 hover:text-red-600 pt-1">
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
}
