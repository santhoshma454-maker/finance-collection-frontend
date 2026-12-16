import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function OrganizationSwitcher() {
  const { organization, organizations, selectOrganization } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const switchTo = async (id) => {
    setOpen(false);
    if (organization && id === organization.id) return;
    setBusy(true);
    try {
      await selectOrganization(id); // new token + new context; DashboardLayout remounts pages
    } finally {
      setBusy(false);
    }
  };

  if (!organization) {
    return (
      <button onClick={() => navigate('/select-organization')} className="btn-secondary text-xs">
        Select organization
      </button>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        disabled={busy}
        className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-600 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 max-w-[220px]"
        title="Switch organization"
      >
        {organization.logoUrl && <img src={organization.logoUrl} alt="" className="w-5 h-5 object-contain" />}
        <span className="truncate font-medium">{organization.name}</span>
        <span className="material-icons text-base">{organizations.length > 1 ? 'expand_more' : 'business'}</span>
      </button>
      {open && organizations.length > 1 && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full mt-2 w-64 bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-lg shadow-lg z-40 overflow-hidden">
            {organizations.map((o) => (
              <button
                key={o.id}
                onClick={() => switchTo(o.id)}
                className={`w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center justify-between ${
                  o.id === organization.id ? 'font-semibold text-brand-blue-600' : 'text-gray-700 dark:text-gray-200'
                }`}
              >
                <span className="truncate">{o.name}</span>
                {o.id === organization.id && <span className="material-icons text-base">check</span>}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
