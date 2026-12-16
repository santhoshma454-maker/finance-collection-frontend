import React, { useEffect, useState } from 'react';
import { getOrgSettings, updateOrgSettings } from '../api/organizationApi';
import { useAuth } from '../context/AuthContext';

export default function OrganizationSettings() {
  const { organization } = useAuth();
  const [s, setS] = useState(null);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getOrgSettings().then(setS).catch(() => setError('Failed to load settings.'));
  }, []);

  const set = (k, v) => setS((prev) => ({ ...prev, [k]: v }));

  const save = async (e) => {
    e.preventDefault();
    setSaving(true); setMsg(''); setError('');
    try {
      setS(await updateOrgSettings({
        ...s,
        monthlyContributionAmount: Number(s.monthlyContributionAmount),
        defaultInterestRate: Number(s.defaultInterestRate),
        defaultEmiDurationMonths: Number(s.defaultEmiDurationMonths),
      }));
      setMsg('Settings saved.');
    } catch (err) {
      setError(err.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  if (!s) return <p className="text-gray-400">{error || 'Loading...'}</p>;

  const input = (k, label, type = 'text', extra = {}) => (
    <div>
      <label className="label-text">{label}</label>
      <input className="input-field" type={type} value={s[k] ?? ''} onChange={(e) => set(k, e.target.value)} {...extra} />
    </div>
  );

  return (
    <form onSubmit={save} className="space-y-4 max-w-3xl">
      <h1 className="text-xl font-bold text-gray-800 dark:text-white">Settings — {organization?.name}</h1>
      {msg && <div className="bg-green-50 text-green-700 text-sm px-3 py-2 rounded-lg">{msg}</div>}
      {error && <div className="bg-red-50 text-red-600 text-sm px-3 py-2 rounded-lg">{error}</div>}
      <div className="card grid sm:grid-cols-2 gap-4">
        {input('monthlyContributionAmount', 'Monthly Contribution Amount', 'number', { min: 0, step: '0.01' })}
        {input('defaultInterestRate', 'Default Interest Rate (₹ per ₹100 per month)', 'number', { min: 0, step: '0.01' })}
        {input('defaultEmiDurationMonths', 'Default EMI Duration (months)', 'number', { min: 1 })}
        {input('receiptPrefix', 'Receipt Prefix (e.g. A → REC-A-2026-000001)', 'text', { maxLength: 10 })}
        {input('currency', 'Currency')}
        {input('paymentModes', 'Payment Modes (comma separated)')}
        <div className="sm:col-span-2">
          <label className="label-text">Penalty Rules</label>
          <textarea className="input-field" rows={3} value={s.penaltyRules || ''} onChange={(e) => set('penaltyRules', e.target.value)} />
        </div>
        <div className="sm:col-span-2">
          <label className="label-text">Receipt Footer Text</label>
          <textarea className="input-field" rows={2} value={s.receiptFooterText || ''} onChange={(e) => set('receiptFooterText', e.target.value)} />
        </div>
      </div>
      <p className="text-xs text-gray-400">Organization name, address and logo are managed by the Super Admin under Organizations.</p>
      <button className="btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Settings'}</button>
    </form>
  );
}
