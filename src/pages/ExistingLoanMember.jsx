import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import MemberSearchBar from '../components/common/MemberSearchBar';
import MemberFormModal from './MemberFormModal';
import LoanDetailModal from './LoanDetailModal';
import { createMember } from '../api/memberApi';
import { createExistingLoan, downloadLoanStatement } from '../api/loanApi';

function round2(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

const emptyFormState = {
  loanStartDate: todayStr(),
  originalLoanAmount: '',
  totalInstallments: '',
  installmentAmount: '',
  installmentsPaid: '',
  interestRate: '1',
  nextEmiDueDate: '',
};

export default function ExistingLoanMember() {
  const navigate = useNavigate();

  const [member, setMember] = useState(null);
  const [showAddMember, setShowAddMember] = useState(false);

  const [form, setForm] = useState(emptyFormState);

  // Overridable calculated fields: null = auto-calculated, otherwise the admin's manual value
  const [pendingOverride, setPendingOverride] = useState(null);
  const [totalPaidOverride, setTotalPaidOverride] = useState(null);
  const [pendingAmountOverride, setPendingAmountOverride] = useState(null);
  const [interestAmountOverride, setInterestAmountOverride] = useState(null);
  const [statusOverride, setStatusOverride] = useState(null);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedLoan, setSavedLoan] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  const handleFieldChange = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
  };

  const handleSelectMember = (m) => {
    setMember(m);
    setSavedLoan(null);
    setError('');
  };

  const handleAddNewMember = async (formData) => {
    const created = await createMember(formData);
    setShowAddMember(false);
    handleSelectMember(created);
  };

  const resetAll = () => {
    setMember(null);
    setForm(emptyFormState);
    setPendingOverride(null);
    setTotalPaidOverride(null);
    setPendingAmountOverride(null);
    setInterestAmountOverride(null);
    setStatusOverride(null);
    setSavedLoan(null);
    setError('');
  };

  // --- Live calculations ---
  const totalN = Number(form.totalInstallments) || 0;
  const paidN = Number(form.installmentsPaid) || 0;
  const instAmt = Number(form.installmentAmount) || 0;
  const loanAmt = Number(form.originalLoanAmount) || 0;
  const rate = Number(form.interestRate) || 0;

  const computedPending = Math.max(totalN - paidN, 0);
  const computedTotalPaid = round2(paidN * instAmt);
  const computedPendingAmount = round2(computedPending * instAmt);
  const computedInterestAmount = round2(loanAmt * (rate / 100) * totalN);
  const computedStatus = totalN > 0 && computedPending === 0 ? 'CLOSED' : 'ACTIVE';

  const pendingInstallments = pendingOverride !== null ? pendingOverride : computedPending;
  const totalAmountPaid = totalPaidOverride !== null ? totalPaidOverride : computedTotalPaid;
  const pendingLoanAmount = pendingAmountOverride !== null ? pendingAmountOverride : computedPendingAmount;
  const interestAmount = interestAmountOverride !== null ? interestAmountOverride : computedInterestAmount;
  const loanStatus = statusOverride !== null ? statusOverride : computedStatus;

  // --- Validation ---
  const validationErrors = [];
  if (!member) validationErrors.push('Select or add a member first.');
  if (loanAmt < 0) validationErrors.push('Original loan amount cannot be negative.');
  if (totalN < 1) validationErrors.push('Total number of installments must be at least 1.');
  if (instAmt <= 0) validationErrors.push('Installment amount must be greater than zero.');
  if (paidN < 0) validationErrors.push('Number of installments paid cannot be negative.');
  if (paidN > totalN) validationErrors.push('Paid installments cannot be greater than total installments.');
  if (pendingInstallments < 0) validationErrors.push('Pending installments cannot be negative.');
  if (pendingInstallments > totalN) validationErrors.push('Pending installments cannot exceed total installments.');
  if (totalAmountPaid < 0) validationErrors.push('Total amount paid cannot be negative.');
  if (pendingLoanAmount < 0) validationErrors.push('Pending loan amount cannot be negative.');
  if (interestAmount < 0) validationErrors.push('Interest amount cannot be negative.');
  if (rate < 0) validationErrors.push('Interest rate cannot be negative.');
  if (!form.loanStartDate) validationErrors.push('Loan start date is required.');
  if (!form.nextEmiDueDate) validationErrors.push('Next EMI due date is required.');

  const isValid = validationErrors.length === 0;

  const handleSave = async () => {
    if (!isValid) return;
    setSaving(true);
    setError('');
    try {
      const result = await createExistingLoan({
        memberId: member.id,
        loanStartDate: form.loanStartDate,
        originalLoanAmount: loanAmt,
        totalInstallments: totalN,
        installmentAmount: instAmt,
        installmentsPaid: paidN,
        interestRate: rate,
        nextEmiDueDate: form.nextEmiDueDate,
        pendingInstallments,
        totalAmountPaid,
        pendingLoanAmount,
        interestAmount,
        loanStatus,
      });
      setSavedLoan(result);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save existing loan.');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateLoan = () => {
    navigate(`/loan-update?memberId=${member.id}`);
  };

  const progressPct = savedLoan && savedLoan.numberOfInstallments > 0
    ? Math.round((savedLoan.installmentsPaid / savedLoan.numberOfInstallments) * 100)
    : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white">Existing Loan Member</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Add a member who already had a loan before joining, and record its current status
        </p>
      </div>

      {/* Step 1: Member selection */}
      <div className="card space-y-3">
        <h3 className="font-semibold text-gray-700 dark:text-white">1. Member Details</h3>
        {member ? (
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-brand-blue-100 text-brand-blue-700 flex items-center justify-center text-lg font-bold flex-shrink-0">
                {member.name?.[0]?.toUpperCase() || '?'}
              </div>
              <div>
                <p className="font-bold text-gray-800 dark:text-white">{member.name}</p>
                <p className="text-xs text-gray-400">{member.memberCode} &middot; {member.mobileNumber || 'No mobile on file'}</p>
              </div>
            </div>
            <button onClick={resetAll} className="btn-secondary text-xs px-3 py-1.5">Change Member</button>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <MemberSearchBar onSelect={handleSelectMember} placeholder="Search by Member ID, Name, or Mobile Number..." />
            </div>
            <button onClick={() => setShowAddMember(true)} className="btn-secondary flex items-center gap-2 text-sm whitespace-nowrap">
              <span className="material-icons text-lg">person_add</span> Add New Member
            </button>
          </div>
        )}
      </div>

      {member && !savedLoan && (
        <>
          {/* Step 2: Existing loan details */}
          <div className="card space-y-5">
            <h3 className="font-semibold text-gray-700 dark:text-white">2. Existing Loan Details</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="label-text">Loan Start Date *</label>
                <input type="date" className="input-field" value={form.loanStartDate} onChange={handleFieldChange('loanStartDate')} required />
              </div>
              <div>
                <label className="label-text">Original Loan Amount (₹) *</label>
                <input type="number" className="input-field" value={form.originalLoanAmount} onChange={handleFieldChange('originalLoanAmount')} min={0} step="0.01" required />
              </div>
              <div>
                <label className="label-text">Total Number of Installments *</label>
                <input type="number" className="input-field" value={form.totalInstallments} onChange={handleFieldChange('totalInstallments')} min={1} step="1" required />
              </div>
              <div>
                <label className="label-text">Installment Amount (₹) *</label>
                <input type="number" className="input-field" value={form.installmentAmount} onChange={handleFieldChange('installmentAmount')} min={0.01} step="0.01" required />
              </div>
              <div>
                <label className="label-text">Number of Installments Paid *</label>
                <input type="number" className="input-field" value={form.installmentsPaid} onChange={handleFieldChange('installmentsPaid')} min={0} step="1" required />
              </div>
              <div>
                <label className="label-text">Interest Rate (₹ per ₹100 / month) *</label>
                <input type="number" className="input-field" value={form.interestRate} onChange={handleFieldChange('interestRate')} min={0} step="0.1" required />
              </div>
              <div>
                <label className="label-text">Next EMI Due Date *</label>
                <input type="date" className="input-field" value={form.nextEmiDueDate} onChange={handleFieldChange('nextEmiDueDate')} required />
              </div>
            </div>

            {/* Auto-calculated fields */}
            <div className="border-t border-gray-100 dark:border-gray-700 pt-4">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Automatically Calculated (adjustable if required)</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <CalculatedField
                  label="Pending Installments"
                  value={pendingInstallments}
                  isOverridden={pendingOverride !== null}
                  onChange={(v) => setPendingOverride(v === '' ? null : Number(v))}
                  onReset={() => setPendingOverride(null)}
                  step="1"
                />
                <CalculatedField
                  label="Total Amount Paid (₹)"
                  value={totalAmountPaid}
                  isOverridden={totalPaidOverride !== null}
                  onChange={(v) => setTotalPaidOverride(v === '' ? null : Number(v))}
                  onReset={() => setTotalPaidOverride(null)}
                  step="0.01"
                />
                <CalculatedField
                  label="Pending Loan Amount (₹)"
                  value={pendingLoanAmount}
                  isOverridden={pendingAmountOverride !== null}
                  onChange={(v) => setPendingAmountOverride(v === '' ? null : Number(v))}
                  onReset={() => setPendingAmountOverride(null)}
                  step="0.01"
                />
                <CalculatedField
                  label="Interest Amount (₹)"
                  value={interestAmount}
                  isOverridden={interestAmountOverride !== null}
                  onChange={(v) => setInterestAmountOverride(v === '' ? null : Number(v))}
                  onReset={() => setInterestAmountOverride(null)}
                  step="0.01"
                />
              </div>

              <div className="mt-4 max-w-xs">
                <label className="label-text flex items-center gap-2">
                  Loan Status
                  {statusOverride !== null && (
                    <button type="button" onClick={() => setStatusOverride(null)} className="text-[10px] text-brand-blue-600 hover:underline">reset</button>
                  )}
                </label>
                <select className="input-field" value={loanStatus} onChange={(e) => setStatusOverride(e.target.value)}>
                  <option value="ACTIVE">Active</option>
                  <option value="CLOSED">Closed</option>
                </select>
              </div>
            </div>

            {validationErrors.length > 0 && (
              <div className="bg-amber-50 dark:bg-amber-900/10 border border-amber-100 dark:border-amber-900/30 rounded-lg p-3 text-xs text-amber-700 space-y-1">
                {validationErrors.map((e) => <p key={e}>&bull; {e}</p>)}
              </div>
            )}
            {error && <div className="bg-red-50 text-red-600 text-sm px-3 py-2 rounded-lg">{error}</div>}

            <button onClick={handleSave} disabled={!isValid || saving} className="btn-primary w-full flex items-center justify-center gap-2">
              <span className="material-icons text-lg">save</span>
              {saving ? 'Saving...' : 'Save Existing Loan'}
            </button>
          </div>
        </>
      )}

      {/* Step 3: Success + Loan Summary */}
      {savedLoan && (
        <div className="space-y-6">
          <div className="card bg-brand-green-50 dark:bg-brand-green-900/10 border-brand-green-100 dark:border-brand-green-900/30 flex items-center gap-3">
            <span className="material-icons text-brand-green-600 text-3xl">check_circle</span>
            <div>
              <p className="font-semibold text-brand-green-700">Existing loan saved successfully</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">This loan is now fully integrated with Payment Collection, Member Summary, and Reports.</p>
            </div>
          </div>

          <div className="card">
            <h3 className="font-semibold text-gray-700 dark:text-white mb-4">Loan Summary</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 text-sm mb-5">
              <SummaryField label="Member Name" value={savedLoan.memberName} />
              <SummaryField label="Member ID" value={savedLoan.memberCode} />
              <SummaryField label="Original Loan Amount" value={`₹${savedLoan.loanAmount.toLocaleString('en-IN')}`} />
              <SummaryField label="Total Installments" value={savedLoan.numberOfInstallments} />
              <SummaryField label="Paid Installments" value={savedLoan.installmentsPaid} color="text-brand-green-600" />
              <SummaryField label="Pending Installments" value={savedLoan.remainingEmis} color="text-amber-600" />
              <SummaryField label="Installment Amount" value={`₹${savedLoan.emiAmount.toLocaleString('en-IN')}`} />
              <SummaryField label="Total Amount Paid" value={`₹${savedLoan.totalEmiPaid.toLocaleString('en-IN')}`} color="text-brand-green-600" />
              <SummaryField label="Pending Loan Amount" value={`₹${savedLoan.remainingBalance.toLocaleString('en-IN')}`} color="text-amber-600" />
              <SummaryField label="Interest Amount" value={`₹${savedLoan.totalInterest.toLocaleString('en-IN')}`} />
              <SummaryField label="Next EMI Due Date" value={savedLoan.nextEmiDueDate || '-'} />
              <div>
                <p className="text-gray-400 text-xs">Loan Status</p>
                <span className={savedLoan.status === 'ACTIVE' ? 'badge-active' : 'badge-inactive'}>{savedLoan.status}</span>
              </div>
            </div>

            {/* Progress bar: paid vs pending installments */}
            <div className="mb-2 flex justify-between text-xs text-gray-500">
              <span>{savedLoan.installmentsPaid} of {savedLoan.numberOfInstallments} installments paid</span>
              <span>{progressPct}%</span>
            </div>
            <div className="w-full h-3 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden mb-6">
              <div className="h-full bg-gradient-to-r from-brand-green-500 to-brand-blue-600" style={{ width: `${progressPct}%` }} />
            </div>

            <div className="flex flex-wrap gap-3">
              <button onClick={() => setShowDetailModal(true)} className="btn-secondary flex items-center gap-2 text-sm">
                <span className="material-icons text-lg">visibility</span> View Loan Details
              </button>
              <button onClick={handleUpdateLoan} className="btn-secondary flex items-center gap-2 text-sm">
                <span className="material-icons text-lg">edit_note</span> Update Loan
              </button>
              <button onClick={() => setShowDetailModal(true)} className="btn-secondary flex items-center gap-2 text-sm">
                <span className="material-icons text-lg">history</span> View EMI History
              </button>
              <button onClick={() => downloadLoanStatement(savedLoan.id)} className="btn-secondary flex items-center gap-2 text-sm">
                <span className="material-icons text-lg">picture_as_pdf</span> Print Loan Statement
              </button>
              <button onClick={resetAll} className="btn-primary flex items-center gap-2 text-sm ml-auto">
                <span className="material-icons text-lg">add_circle</span> Add Another
              </button>
            </div>
          </div>
        </div>
      )}

      {showAddMember && (
        <MemberFormModal member={null} onClose={() => setShowAddMember(false)} onSave={handleAddNewMember} />
      )}

      {showDetailModal && savedLoan && (
        <LoanDetailModal loan={savedLoan} onClose={() => setShowDetailModal(false)} onLoanUpdated={() => {}} />
      )}
    </div>
  );
}

function CalculatedField({ label, value, isOverridden, onChange, onReset, step }) {
  return (
    <div>
      <label className="label-text flex items-center gap-2">
        {label}
        {isOverridden && (
          <button type="button" onClick={onReset} className="text-[10px] text-brand-blue-600 hover:underline">reset</button>
        )}
      </label>
      <input
        type="number"
        className={`input-field ${isOverridden ? 'border-brand-blue-400' : ''}`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        step={step}
      />
    </div>
  );
}

function SummaryField({ label, value, color }) {
  return (
    <div>
      <p className="text-gray-400 text-xs">{label}</p>
      <p className={`font-medium text-gray-800 dark:text-white ${color || ''}`}>{value}</p>
    </div>
  );
}
