import React, { useState, useEffect, useMemo } from 'react';

const emptyForm = {
  name: '',
  mobileNumber: '',
  address: '',
  aadhaarNumber: '',
  joiningDate: new Date().toISOString().slice(0, 10),
  status: 'ACTIVE',
  monthlyAmount: 500,
  // Financial & loan details (all optional)
  principalAmount: '',
  loanAmount: '',
  totalInstallments: '',
  installmentAmount: '',
  paidInstallments: '',
  remainingLoanBalance: '',
  interestMethod: 'FLAT_ORIGINAL',
  interestRate: '',
  monthlyInterestAmount: '',
  otherCharges: '',
  loanStartDate: '',
  loanStatus: 'NO_LOAN',
};

const INTEREST_METHODS = [
  { value: 'FLAT_ORIGINAL', label: 'Flat - % per month on original loan amount' },
  { value: 'REDUCING', label: 'Reducing - % per month on remaining balance' },
  { value: 'MANUAL', label: 'Manual - enter the monthly interest amount' },
];

const isBlank = (v) => v === '' || v === null || v === undefined;
const num = (v) => (isBlank(v) || Number.isNaN(Number(v)) ? 0 : Number(v));
const round2 = (v) => Math.round(v * 100) / 100;
const toStr = (v) => (isBlank(v) ? '' : String(v));
const toNum = (v) => (isBlank(v) ? null : Number(v));

/**
 * Values the form can work out by itself. They are shown as auto-filled but stay editable
 * (except where noted) - once the user types a value it is kept until they press "Auto".
 *  installment      = loan / total installments           (principal part only; interest is separate)
 *  balance          = loan - paid installments * installment
 *  interest         = FLAT: loan * rate%   |  REDUCING: balance * rate%  |  MANUAL: user entered
 */
function computeAuto(f) {
  const hasLoan = !isBlank(f.loanAmount);
  const installment = hasLoan && num(f.totalInstallments) > 0 ? round2(num(f.loanAmount) / num(f.totalInstallments)) : '';
  return { installment };
}

export default function MemberFormModal({ member, onClose, onSave }) {
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  // fields the user has typed over (so auto-calculation stops overwriting them)
  // A running Loan record owns the loan figures; they are shown here read-only (edit in Loan Management)
  const locked = !!member?.hasActiveLoan;
  const [manual, setManual] = useState({ installmentAmount: false, remainingLoanBalance: false });

  useEffect(() => {
    if (member) {
      const loaded = {
        name: member.name || '',
        mobileNumber: member.mobileNumber || '',
        address: member.address || '',
        aadhaarNumber: member.aadhaarNumber || '',
        joiningDate: member.joiningDate || new Date().toISOString().slice(0, 10),
        status: member.status || 'ACTIVE',
        monthlyAmount: member.monthlyAmount || 500,
        principalAmount: toStr(member.principalAmount),
        loanAmount: toStr(member.loanAmount),
        totalInstallments: toStr(member.totalInstallments),
        installmentAmount: toStr(member.installmentAmount),
        paidInstallments: toStr(member.paidInstallments),
        remainingLoanBalance: toStr(member.remainingLoanBalance),
        interestMethod: member.interestMethod || 'FLAT_ORIGINAL',
        interestRate: toStr(member.interestRate),
        monthlyInterestAmount: toStr(member.monthlyInterestAmount),
        otherCharges: toStr(member.otherCharges),
        loanStartDate: member.loanStartDate || '',
        loanStatus: member.loanStatus || 'NO_LOAN',
      };
      setForm(loaded);
      // Saved values that differ from what the formulas would give are treated as manual overrides
      const auto = computeAuto(loaded);
      const inst = loaded.installmentAmount;
      const instVal = inst !== '' ? num(inst) : auto.installment;
      const autoBal = loaded.loanAmount !== '' ? Math.max(0, round2(num(loaded.loanAmount) - num(loaded.paidInstallments) * num(instVal))) : '';
      setManual({
        installmentAmount: inst !== '' && auto.installment !== '' && num(inst) !== auto.installment,
        remainingLoanBalance: loaded.remainingLoanBalance !== '' && autoBal !== '' && num(loaded.remainingLoanBalance) !== autoBal,
      });
    } else {
      setForm(emptyForm);
      setManual({ installmentAmount: false, remainingLoanBalance: false });
    }
  }, [member]);

  const handleChange = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
  };

  // Loan amount entered while status is "No Loan" -> assume the loan is active
  const handleLoanAmountChange = (e) => {
    const value = e.target.value;
    setForm((f) => ({
      ...f,
      loanAmount: value,
      loanStatus: f.loanStatus === 'NO_LOAN' && num(value) > 0 ? 'ACTIVE' : f.loanStatus,
    }));
  };

  const handleManual = (field) => (e) => {
    const value = e.target.value;
    setManual((m) => ({ ...m, [field]: value !== '' }));
    setForm((f) => ({ ...f, [field]: value }));
  };

  // ---- derived values shown in the form ----
  const calc = useMemo(() => {
    const auto = computeAuto(form);
    const installment = manual.installmentAmount || locked ? form.installmentAmount : auto.installment;
    const hasLoan = !isBlank(form.loanAmount);
    const balanceAuto = hasLoan ? Math.max(0, round2(num(form.loanAmount) - num(form.paidInstallments) * num(installment))) : '';
    const balance = manual.remainingLoanBalance || locked ? form.remainingLoanBalance : balanceAuto;
    const remaining = isBlank(form.totalInstallments) ? '' : Math.max(0, num(form.totalInstallments) - num(form.paidInstallments));

    let interest;
    if (locked) interest = form.monthlyInterestAmount;
    else if (form.interestMethod === 'MANUAL') interest = form.monthlyInterestAmount;
    else if (isBlank(form.interestRate)) interest = '';
    else if (form.interestMethod === 'REDUCING') interest = hasLoan ? round2((num(balance) * num(form.interestRate)) / 100) : '';
    else interest = hasLoan ? round2((num(form.loanAmount) * num(form.interestRate)) / 100) : '';

    // Total payable this month. Installment = principal part only, interest added once,
    // so nothing is counted twice. Loan parts apply only while the loan is ACTIVE with installments left.
    const loanActive = form.loanStatus === 'ACTIVE';
    const installmentDue = loanActive && num(remaining) > 0 ? num(installment) : 0;
    const interestDue = loanActive ? num(interest) : 0;
    const total = round2(num(form.monthlyAmount) + installmentDue + interestDue + num(form.otherCharges));
    return { installment, balance, balanceAuto, remaining, interest, total, installmentDue, interestDue };
  }, [form, manual, locked]);

  const validate = () => {
    const nonNegative = [
      ['principalAmount', 'Principal Amount'], ['loanAmount', 'Loan Amount'], ['totalInstallments', 'Total Installments'],
      ['installmentAmount', 'Installment Amount'], ['paidInstallments', 'Paid Installments'],
      ['remainingLoanBalance', 'Remaining Loan Balance'], ['interestRate', 'Interest Rate'],
      ['monthlyInterestAmount', 'Monthly Interest Amount'], ['otherCharges', 'Other Charges'], ['monthlyAmount', 'Monthly Contribution'],
    ];
    for (const [key, label] of nonNegative) {
      if (!isBlank(form[key]) && (Number.isNaN(Number(form[key])) || Number(form[key]) < 0)) return `${label} must be a number, 0 or more`;
    }
    for (const [key, label] of [['totalInstallments', 'Total Installments'], ['paidInstallments', 'Paid Installments']]) {
      if (!isBlank(form[key]) && !Number.isInteger(Number(form[key]))) return `${label} must be a whole number`;
    }
    if (!isBlank(form.interestRate) && Number(form.interestRate) > 100) return 'Interest Rate cannot be more than 100%';
    if (!isBlank(form.paidInstallments) && isBlank(form.totalInstallments) && Number(form.paidInstallments) > 0)
      return 'Enter Total Installments before Paid Installments';
    if (!isBlank(form.totalInstallments) && num(form.paidInstallments) > num(form.totalInstallments))
      return 'Paid Installments cannot exceed Total Installments';
    if (!isBlank(form.loanAmount) && num(calc.balance) > num(form.loanAmount))
      return 'Remaining Loan Balance cannot exceed the Loan Amount';
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }
    setSaving(true);
    setError('');
    try {
      // Send the resolved values; blank financial fields go as null (member without a loan)
      await onSave({
        ...form,
        principalAmount: toNum(form.principalAmount),
        loanAmount: toNum(form.loanAmount),
        totalInstallments: toNum(form.totalInstallments),
        installmentAmount: toNum(calc.installment),
        paidInstallments: toNum(form.paidInstallments),
        remainingLoanBalance: toNum(calc.balance),
        interestMethod: form.interestMethod,
        interestRate: toNum(form.interestRate),
        monthlyInterestAmount: toNum(calc.interest),
        otherCharges: toNum(form.otherCharges),
        loanStartDate: form.loanStartDate || null,
        loanStatus: form.loanStatus,
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save member');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-lg sm:max-w-2xl max-h-[90vh] overflow-y-auto">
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

          <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-400">Personal Information</h3>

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

          <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-400 pt-2">Membership Information</h3>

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


          <div className="border-t border-gray-100 dark:border-gray-700 pt-4 space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-400">Financial &amp; Loan Details</h3>
            <p className="text-xs text-gray-400 -mt-2">
              {locked
                ? 'This member has a running loan. Loan figures below come from Loan Management and update automatically as EMIs are paid; only Principal Amount and Other Charges can be edited here.'
                : 'Optional. Leave blank for members without a loan. Saving with Loan Status "Active" creates the loan and its EMI schedule, which then appears in Payment Collection and Loan Management.'}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Principal Amount (₹)</label>
              <input type="number" className="input-field" value={form.principalAmount} onChange={handleChange('principalAmount')} min={0} step="0.01" />
            </div>
              <div>
                <label className="label-text">Loan Status</label>
                <select className="input-field" value={form.loanStatus} onChange={handleChange('loanStatus')} disabled={locked}>
                  <option value="NO_LOAN">No Loan</option>
                  <option value="ACTIVE">Active</option>
                  <option value="COMPLETED">Completed</option>
                </select>
              </div>
              <div>
                <label className="label-text">Loan Amount (₹)</label>
                <input type="number" className="input-field" value={form.loanAmount} onChange={handleLoanAmountChange} min={0} step="0.01" disabled={locked} />
              </div>
              <div>
                <label className="label-text">Loan Start Date</label>
                <input type="date" className="input-field" value={form.loanStartDate} onChange={handleChange('loanStartDate')} disabled={locked} />
              </div>
            <div>
              <label className="label-text">Total Installments</label>
              <input type="number" className="input-field" value={form.totalInstallments} onChange={handleChange('totalInstallments')} min={0} step="1" disabled={locked} />
            </div>
              <div>
                <label className="label-text">Installment Amount (₹)</label>
                <div className="flex gap-2">
                  <input type="number" className="input-field" value={calc.installment} onChange={handleManual('installmentAmount')} min={0} step="0.01" disabled={locked} />
                  {manual.installmentAmount && !locked && (
                    <button type="button" className="btn-secondary px-2 text-xs" title="Recalculate from loan amount / installments"
                      onClick={() => { setManual((m) => ({ ...m, installmentAmount: false })); setForm((f) => ({ ...f, installmentAmount: '' })); }}>Auto</button>
                  )}
                </div>
                <p className="text-[11px] text-gray-400 mt-1">Principal part of one installment (interest is separate).</p>
              </div>
            <div>
              <label className="label-text">Paid Installments</label>
              <input type="number" className="input-field" value={form.paidInstallments} onChange={handleChange('paidInstallments')} min={0} step="1" disabled={locked} />
            </div>
              <div>
                <label className="label-text">Remaining Installments</label>
                <input className="input-field bg-gray-50 dark:bg-gray-700/50" value={calc.remaining} readOnly tabIndex={-1} />
              </div>
              <div>
                <label className="label-text">Remaining Loan Balance (₹)</label>
                <div className="flex gap-2">
                  <input type="number" className="input-field" value={calc.balance} onChange={handleManual('remainingLoanBalance')} min={0} step="0.01" disabled={locked} />
                  {manual.remainingLoanBalance && !locked && (
                    <button type="button" className="btn-secondary px-2 text-xs" title="Recalculate: loan amount - paid installments x installment"
                      onClick={() => { setManual((m) => ({ ...m, remainingLoanBalance: false })); setForm((f) => ({ ...f, remainingLoanBalance: '' })); }}>Auto</button>
                  )}
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="label-text">Interest Calculation Method</label>
                <select className="input-field" value={form.interestMethod} onChange={handleChange('interestMethod')} disabled={locked}>
                  {INTEREST_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                </select>
              </div>
              <div>
                <label className="label-text">Interest Rate (% per month)</label>
                <input type="number" className="input-field" value={form.interestRate} onChange={handleChange('interestRate')} min={0} max={100} step="0.01"
                  disabled={locked || form.interestMethod === 'MANUAL'} />
              </div>
              <div>
                <label className="label-text">Monthly Interest Amount (₹)</label>
                {form.interestMethod === 'MANUAL' ? (
                  <input type="number" className="input-field" value={form.monthlyInterestAmount} onChange={handleChange('monthlyInterestAmount')} min={0} step="0.01" />
                ) : (
                  <input className="input-field bg-gray-50 dark:bg-gray-700/50" value={calc.interest} readOnly tabIndex={-1} />
                )}
              </div>
            <div>
              <label className="label-text">Other Charges (₹)</label>
              <input type="number" className="input-field" value={form.otherCharges} onChange={handleChange('otherCharges')} min={0} step="0.01" />
            </div>
              <div>
                <label className="label-text">Total Payable Amount (₹)</label>
                <input className="input-field bg-gray-50 dark:bg-gray-700/50 font-semibold" value={calc.total.toFixed(2)} readOnly tabIndex={-1} />
              </div>
            </div>

            <p className="text-[11px] text-gray-400">
              Total payable = Monthly Contribution (₹{num(form.monthlyAmount)})
              {' '}+ Installment (₹{calc.installmentDue}) + Interest (₹{calc.interestDue}) + Other Charges (₹{num(form.otherCharges)}).
              Installment and interest count only while the loan is Active with installments remaining.
            </p>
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
