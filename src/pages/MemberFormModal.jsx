import React, { useState, useEffect } from 'react';

const emptyForm = {
  name: '',
  mobileNumber: '',
  address: '',
  aadhaarNumber: '',
  joiningDate: new Date().toISOString().slice(0, 10),
  status: 'ACTIVE',
  monthlyAmount: 500,
};

export default function MemberFormModal({ member, onClose, onSave }) {
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (member) {
      setForm({
        name: member.name || '',
        mobileNumber: member.mobileNumber || '',
        address: member.address || '',
        aadhaarNumber: member.aadhaarNumber || '',
        joiningDate: member.joiningDate || new Date().toISOString().slice(0, 10),
        status: member.status || 'ACTIVE',
        monthlyAmount: member.monthlyAmount || 500,
      });
    } else {
      setForm(emptyForm);
    }
  }, [member]);

  const handleChange = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await onSave(form);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save member');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-gray-700">
          <h2 className="font-semibold text-gray-800 dark:text-white">
            {member ? 'Edit Member' : 'Add New Member'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <span className="material-icons">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && <div className="bg-red-50 text-red-600 text-sm px-3 py-2 rounded-lg">{error}</div>}

          <div>
            <label className="label-text">Full Name *</label>
            <input className="input-field" value={form.name} onChange={handleChange('name')} required />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label-text">Mobile Number</label>
              <input className="input-field" value={form.mobileNumber} onChange={handleChange('mobileNumber')} maxLength={15} />
            </div>
            <div>
              <label className="label-text">Aadhaar Number</label>
              <input className="input-field" value={form.aadhaarNumber} onChange={handleChange('aadhaarNumber')} maxLength={20} />
            </div>
          </div>

          <div>
            <label className="label-text">Address</label>
            <textarea className="input-field" rows={2} value={form.address} onChange={handleChange('address')} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label-text">Joining Date</label>
              <input type="date" className="input-field" value={form.joiningDate} onChange={handleChange('joiningDate')} />
            </div>
            <div>
              <label className="label-text">Status</label>
              <select className="input-field" value={form.status} onChange={handleChange('status')}>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </div>
          </div>

          <div>
            <label className="label-text">Monthly Contribution (₹)</label>
            <input type="number" className="input-field" value={form.monthlyAmount} onChange={handleChange('monthlyAmount')} min={0} step="0.01" />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : 'Save Member'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
