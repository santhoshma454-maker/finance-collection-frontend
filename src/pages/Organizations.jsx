import React, { useEffect, useState, useCallback } from 'react';
import {
  getOrganizations, createOrganization, updateOrganization, setOrganizationStatus,
} from '../api/organizationApi';
import { useAuth } from '../context/AuthContext';

const empty = {
  name: '', registrationNumber: '', address: '', city: '', state: '', pinCode: '',
  mobileNumber: '', email: '', logoUrl: '', contactPerson: '',
};

const fields = [
  ['name', 'Organization Name *', true],
  ['registrationNumber', 'Registration Number'],
  ['contactPerson', 'Contact Person'],
  ['mobileNumber', 'Mobile Number'],
  ['email', 'Email'],
  ['address', 'Address'],
  ['city', 'City'],
  ['state', 'State'],
  ['pinCode', 'PIN Code'],
  ['logoUrl', 'Logo URL (https://...)'],
];

export default function Organizations() {
  const { selectOrganization } = useAuth();
  const [orgs, setOrgs] = useState([]);
  const [query, setQuery] = useState('');
  const [form, setForm] = useState(null); // null = closed
  const [viewing, setViewing] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async (q = '') => {
    try {
      setOrgs(await getOrganizations(q));
    } catch {
      setError('Failed to load organizations.');
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (form.id) await updateOrganization(form.id, form);
      else await createOrganization(form);
      setForm(null);
      load(query);
    } catch (err) {
      setError(err.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (o) => {
    try {
      await setOrganizationStatus(o.id, o.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE');
      load(query);
    } catch (err) {
      setError(err.response?.data?.message || 'Status change failed');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-gray-800 dark:text-white">Organization Management</h1>
        <button className="btn-primary" onClick={() => setForm({ ...empty })}>+ New Organization</button>
      </div>

      <input
        className="input-field max-w-sm"
        placeholder="Search by name, registration no., city..."
        value={query}
        onChange={(e) => { setQuery(e.target.value); load(e.target.value); }}
      />

      {error && <div className="bg-red-50 text-red-600 text-sm px-3 py-2 rounded-lg border border-red-100">{error}</div>}

      <div className="card overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-gray-500 bg-gray-50 dark:bg-gray-700/50">
            <tr>
              <th className="px-4 py-3">ID</th><th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">City</th><th className="px-4 py-3">Contact</th>
              <th className="px-4 py-3">Status</th><th className="px-4 py-3">Created</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-700 text-gray-700 dark:text-gray-200">
            {orgs.map((o) => (
              <tr key={o.id}>
                <td className="px-4 py-3">{o.id}</td>
                <td className="px-4 py-3 font-medium">{o.name}</td>
                <td className="px-4 py-3">{o.city || '-'}</td>
                <td className="px-4 py-3">{o.contactPerson || '-'} {o.mobileNumber && `· ${o.mobileNumber}`}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded-full text-xs ${o.status === 'ACTIVE' ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-600'}`}>
                    {o.status}
                  </span>
                </td>
                <td className="px-4 py-3">{o.createdDate}</td>
                <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                  <button className="text-brand-blue-600 hover:underline" onClick={() => setViewing(o)}>View</button>
                  <button className="text-brand-blue-600 hover:underline" onClick={() => setForm({ ...empty, ...o })}>Edit</button>
                  <button className="text-amber-600 hover:underline" onClick={() => toggle(o)}>
                    {o.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                  </button>
                  {o.status === 'ACTIVE' && (
                    <button className="text-green-600 hover:underline"
                      onClick={async () => { await selectOrganization(o.id); window.location.href = '/dashboard'; }}>
                      Open
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {orgs.length === 0 && (
              <tr><td colSpan="7" className="px-4 py-8 text-center text-gray-400">No organizations found.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {viewing && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setViewing(null)}>
          <div className="card w-full max-w-lg space-y-2" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-gray-800 dark:text-white">{viewing.name}</h2>
            {viewing.logoUrl && <img src={viewing.logoUrl} alt="" className="h-14 object-contain" />}
            <dl className="grid grid-cols-2 gap-2 text-sm text-gray-700 dark:text-gray-200">
              {[['Organization ID', viewing.id], ['Registration No.', viewing.registrationNumber], ['Contact Person', viewing.contactPerson],
                ['Mobile', viewing.mobileNumber], ['Email', viewing.email], ['Address', viewing.address],
                ['City', viewing.city], ['State', viewing.state], ['PIN', viewing.pinCode],
                ['Status', viewing.status], ['Created', viewing.createdDate]].map(([k, v]) => (
                <div key={k}><dt className="text-xs text-gray-400">{k}</dt><dd>{v || '-'}</dd></div>
              ))}
            </dl>
            <button className="btn-secondary w-full" onClick={() => setViewing(null)}>Close</button>
          </div>
        </div>
      )}

      {form && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <form onSubmit={save} className="card w-full max-w-2xl space-y-3 max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-bold text-gray-800 dark:text-white">{form.id ? 'Edit Organization' : 'New Organization'}</h2>
            <div className="grid sm:grid-cols-2 gap-3">
              {fields.map(([key, label, req]) => (
                <div key={key}>
                  <label className="label-text">{label}</label>
                  <input className="input-field" required={!!req} value={form[key] || ''}
                    onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn-secondary" onClick={() => setForm(null)}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
