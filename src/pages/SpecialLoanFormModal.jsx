import React, { useState, useEffect, useMemo } from 'react';
import { getMembers } from '../api/memberApi';
import { getSpecialLoanSuretyOptions } from '../api/specialLoanApi';
import SuretyPicker from '../components/common/SuretyPicker';

export const ACTIVE_SPECIAL_LOAN_MESSAGE =
  'This member already has an active special loan. A new special loan can only be disbursed after the existing special loan is fully cleared.';

const today = () => new Date().toISOString().slice(0, 10);

const emptyForm = () => ({
  memberId: '',
  loanAmount: '',
  loanDate: today(),
  interestRate: 1,
  numberOfInstallments: 10,
  emiStartDate: today(),
  suretyMemberId: null,
  remarks: '',
});

export default function SpecialLoanFormModal({ onClose, onSave, activeMemberIds }) {
  const [members, setMembers] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getMembers().then((data) => setMembers(data.filter((m) => m.status === 'ACTIVE')));
  }, []);

  const handleChange = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  // Same flat "per ₹100 per month" calculation as regular loans. Preview only - the server recalculates on save.
  const preview = useMemo(() => {
    const principal = Number(form.loanAmount) || 0;
    const rate = Number(form.interestRate) || 0;
    const n = Number(form.numberOfInstallments) || 0;
    if (principal <= 0 || n <= 0) return null;
    const totalInterest = Math.round(principal * (rate / 100) * n * 100) / 100;
    const totalPayable = Math.round((principal + totalInterest) * 100) / 100;
    const emiAmount = Math.round((totalPayable / n) * 100) / 100;
    return { totalInterest, totalPayable, emiAmount };
  }, [form.loanAmount, form.interestRate, form.numberOfInstallments]);

  const memberBlocked = !!form.memberId && activeMemberIds.has(Number(form.memberId));
  const dateError = form.emiStartDate && form.loanDate && form.emiStartDate < form.loanDate
    ? 'EMI start date cannot be before the loan date' : '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (memberBlocked) { setError(ACTIVE_SPECIAL_LOAN_MESSAGE); return; }
    if (dateError) { setError(dateError); return; }
    if (!Number.isInteger(Number(form.numberOfInstallments))) { setError('Number of installments must be a whole number'); return; }
    setSaving(true);
    setError('');
    try {
      await onSave({
        memberId: Number(form.memberId),
        loanAmount: Number(form.loanAmount),
        loanDate: form.loanDate,
        interestRate: Number(form.interestRate),
        numberOfInstallments: Number(form.numberOfInstallments),
        emiStartDate: form.emiStartDate,
        suretyMemberId: form.suretyMemberId || null,
        remarks: form.remarks.trim() || null,
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create special loan');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-gray-700">
          <h2 className="font-semibold text-gray-800 dark:text-white">Disburse Special Loan</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <span className="material-icons">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && <div className="bg-red-50 text-red-600 text-sm px-3 py-2 rounded-lg">{error}</div>}

          <div>
            <label className="label-text">Member *</label>
            <select className="input-field" value={form.memberId} onChange={handleChange('memberId')} required>
              <option value="">Select an active member...</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.memberCode}){activeMemberIds.has(m.id) ? ' - Active special loan' : ''}
                </option>
              ))}
            </select>
            {memberBlocked && <p className="text-xs text-red-600 mt-1">{ACTIVE_SPECIAL_LOAN_MESSAGE}</p>}
          </div>

          <SuretyPicker
            value={form.suretyMemberId}
            borrowerId={form.memberId ? Number(form.memberId) : null}
            fetchOptions={getSpecialLoanSuretyOptions}
            onChange={(id) => setForm((f) => ({ ...f, suretyMemberId: id }))}
          />

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label-text">Loan Amount (₹) *</label>
              <input type="number" className="input-field" value={form.loanAmount} onChange={handleChange('loanAmount')} required min={1} step="0.01" />
            </div>
            <div>
              <label className="label-text">Loan Date</label>
              <input type="date" className="input-field" value={form.loanDate} onChange={handleChange('loanDate')} required />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label-text">Interest Rate (₹ per ₹100 / month) *</label>
              <input type="number" className="input-field" value={form.interestRate} onChange={handleChange('interestRate')} required min={0} max={100} step="0.1" />
            </div>
            <div>
              <label className="label-text"># of Installments *</label>
              <input type="number" className="input-field" value={form.numberOfInstallments} onChange={handleChange('numberOfInstallments')} required min={1} max={240} step="1" />
            </div>
          </div>

          <div>
            <label className="label-text">EMI Start Date *</label>
            <input type="date" className="input-field" value={form.emiStartDate} onChange={handleChange('emiStartDate')} required min={form.loanDate} />
            {dateError && <p className="text-xs text-red-600 mt-1">{dateError}</p>}
          </div>

          <div>
            <label className="label-text">Remarks <span className="text-gray-400 font-normal">(optional)</span></label>
            <textarea className="input-field" rows={2} maxLength={500} value={form.remarks} onChange={handleChange('remarks')}
              placeholder="Purpose of this special loan" />
          </div>

          {preview && (
            <div className="bg-brand-blue-50 dark:bg-brand-blue-900/10 border border-brand-blue-100 dark:border-brand-blue-900/30 rounded-lg p-3 text-sm space-y-1">
              <div className="flex justify-between"><span className="text-gray-500">Total Interest</span><span className="font-medium text-gray-800 dark:text-white">₹{preview.totalInterest.toLocaleString('en-IN')}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Total Payable</span><span className="font-medium text-gray-800 dark:text-white">₹{preview.totalPayable.toLocaleString('en-IN')}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">EMI per Installment</span><span className="font-semibold text-brand-blue-700">₹{preview.emiAmount.toLocaleString('en-IN')}</span></div>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving || memberBlocked || !!dateError} className="btn-primary disabled:opacity-50">
              {saving ? 'Creating...' : 'Create Special Loan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
