import React, { useState, useCallback, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import MemberSearchBar from '../components/common/MemberSearchBar';
import { getLoans, getEmiSchedule, updatePendingAmount, closeLoan, downloadLoanStatement, getLoanAdjustments } from '../api/loanApi';
import { getMember } from '../api/memberApi';

const statusBadge = {
  PAID: 'badge-paid',
  PENDING: 'badge-pending',
  OVERDUE: 'bg-red-100 text-red-700 text-xs font-semibold px-2 py-1 rounded-full',
};

export default function LoanUpdate() {
  const [searchParams] = useSearchParams();
  const [member, setMember] = useState(null);
  const [loans, setLoans] = useState([]);
  const [selectedLoan, setSelectedLoan] = useState(null);
  const [schedule, setSchedule] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [showPendingModal, setShowPendingModal] = useState(false);
  const [pendingForm, setPendingForm] = useState({ amount: '', reason: '' });
  const [showCloseModal, setShowCloseModal] = useState(false);
  const [closeReason, setCloseReason] = useState('');
  const [adjustments, setAdjustments] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadLoans = useCallback(async (memberId, keepLoanId) => {
    setLoading(true);
    setError('');
    try {
      const data = await getLoans(memberId);
      setLoans(data);
      const chosen = data.find((l) => l.id === keepLoanId) || data[0] || null;
      setSelectedLoan(chosen);
      if (chosen) {
        const [sched, adj] = await Promise.all([getEmiSchedule(chosen.id), getLoanAdjustments(chosen.id)]);
        setSchedule(sched);
        setAdjustments(adj);
      } else {
        setSchedule([]);
        setAdjustments([]);
      }
    } catch {
      setError('Failed to load loan data.');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleSelectMember = useCallback((m) => {
    setMember(m);
    setSuccessMsg('');
    loadLoans(m.id);
  }, [loadLoans]);

  // Pre-select a member when arriving from another page via ?memberId=
  useEffect(() => {
    const memberId = searchParams.get('memberId');
    if (memberId) {
      getMember(memberId).then(handleSelectMember).catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectLoan = async (loan) => {
    setSelectedLoan(loan);
    const [sched, adj] = await Promise.all([getEmiSchedule(loan.id), getLoanAdjustments(loan.id)]);
    setSchedule(sched);
    setAdjustments(adj);
  };

  const refresh = async () => {
    if (member) await loadLoans(member.id, selectedLoan?.id);
  };

  const openPendingModal = () => {
    setPendingForm({ amount: selectedLoan.remainingBalance, reason: '' });
    setShowPendingModal(true);
  };

  const handleUpdatePending = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const updated = await updatePendingAmount(selectedLoan.id, Number(pendingForm.amount), pendingForm.reason);
      setShowPendingModal(false);
      setSuccessMsg(`Pending loan amount updated. Remaining EMIs: ${updated.remainingEmis}`
        + (updated.nextEmiDueDate ? `, next EMI due ${updated.nextEmiDueDate}.` : '.'));
      await refresh();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update pending amount');
    } finally {
      setSaving(false);
    }
  };

  const handleCloseLoan = async () => {
    setSaving(true);
    setError('');
    try {
      await closeLoan(selectedLoan.id, closeReason);
      setShowCloseModal(false);
      setCloseReason('');
      setSuccessMsg('Loan closed.');
      refresh();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to close loan');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white">Loan Update</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">Search a member to view and manage their loan</p>
      </div>

      <div className="card">
        <MemberSearchBar onSelect={handleSelectMember} />
      </div>

      {error && <div className="card text-red-600 text-sm">{error}</div>}
      {successMsg && <div className="card bg-brand-green-50 border-brand-green-100 text-brand-green-700 text-sm">{successMsg}</div>}

      {member && (
        <div className="card flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-brand-blue-100 text-brand-blue-700 flex items-center justify-center text-xl font-bold flex-shrink-0">
            {member.name?.[0]?.toUpperCase() || '?'}
          </div>
          <div>
            <p className="font-bold text-gray-800 dark:text-white">{member.name}</p>
            <p className="text-xs text-gray-400">{member.memberCode} &middot; {member.mobileNumber || 'No mobile on file'}</p>
          </div>
        </div>
      )}

      {loading && <p className="text-sm text-gray-400">Loading loans...</p>}

      {member && !loading && loans.length === 0 && (
        <div className="card text-sm text-gray-400 text-center py-8">This member has no loans on record.</div>
      )}

      {loans.length > 1 && (
        <div className="card">
          <p className="text-sm font-medium text-gray-600 dark:text-gray-300 mb-2">This member has {loans.length} loans - select one:</p>
          <div className="flex flex-wrap gap-2">
            {loans.map((l) => (
              <button
                key={l.id}
                onClick={() => handleSelectLoan(l)}
                className={`px-3 py-1.5 rounded-lg text-sm border ${selectedLoan?.id === l.id
                  ? 'bg-brand-blue-600 text-white border-brand-blue-600'
                  : 'border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300'}`}
              >
                ₹{l.loanAmount.toLocaleString('en-IN')} - {l.status}
              </button>
            ))}
          </div>
        </div>
      )}

      {selectedLoan && (
        <>
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-700 dark:text-white">Loan Details</h3>
              <div className="flex items-center gap-2">
                <span className={selectedLoan.status === 'ACTIVE' ? 'badge-active' : 'badge-inactive'}>{selectedLoan.status}</span>
                {selectedLoan.hasOverdueEmi && <span className="bg-red-100 text-red-700 text-xs font-semibold px-2 py-1 rounded-full">Overdue</span>}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 text-sm">
              <div><p className="text-gray-400 text-xs">Member ID</p><p className="font-medium text-gray-800 dark:text-white">{selectedLoan.memberCode}</p></div>
              <div><p className="text-gray-400 text-xs">Loan Date</p><p className="font-medium text-gray-800 dark:text-white">{selectedLoan.loanDate}</p></div>
              <div><p className="text-gray-400 text-xs">Total Loan Amount</p><p className="font-medium text-gray-800 dark:text-white">₹{selectedLoan.loanAmount.toLocaleString('en-IN')}</p></div>
              <div><p className="text-gray-400 text-xs">Total EMI Paid</p><p className="font-medium text-brand-green-600">₹{selectedLoan.totalEmiPaid.toLocaleString('en-IN')}</p></div>
              <div><p className="text-gray-400 text-xs">Pending Loan Amount</p><p className="font-medium text-amber-600">₹{selectedLoan.remainingBalance.toLocaleString('en-IN')}</p></div>
              <div><p className="text-gray-400 text-xs">Interest Collected</p><p className="font-medium text-gray-800 dark:text-white">₹{selectedLoan.interestCollected.toLocaleString('en-IN')}</p></div>
              <div><p className="text-gray-400 text-xs">EMIs Paid</p><p className="font-medium text-gray-800 dark:text-white">{selectedLoan.installmentsPaid} / {selectedLoan.numberOfInstallments}</p></div>
              <div><p className="text-gray-400 text-xs">Remaining EMIs</p><p className="font-medium text-gray-800 dark:text-white">{selectedLoan.remainingEmis}</p></div>
              <div><p className="text-gray-400 text-xs">Next EMI Due</p><p className="font-medium text-gray-800 dark:text-white">{selectedLoan.nextEmiDueDate || '-'}</p></div>
            </div>

            <div className="flex flex-wrap gap-3 mt-6">
              {selectedLoan.status === 'ACTIVE' && (
                <button onClick={openPendingModal} className="btn-secondary flex items-center gap-2 text-sm">
                  <span className="material-icons text-lg">edit</span> Update Pending Amount
                </button>
              )}
              {selectedLoan.status === 'ACTIVE' && (
                <button onClick={() => setShowCloseModal(true)} className="btn-secondary flex items-center gap-2 text-sm">
                  <span className="material-icons text-lg">lock</span> Close Loan
                </button>
              )}
              <button onClick={() => setShowHistory((s) => !s)} className="btn-secondary flex items-center gap-2 text-sm">
                <span className="material-icons text-lg">history</span> {showHistory ? 'Hide' : 'View'} Repayment History
              </button>
              <button onClick={() => downloadLoanStatement(selectedLoan.id)} className="btn-secondary flex items-center gap-2 text-sm">
                <span className="material-icons text-lg">picture_as_pdf</span> Print / Download Statement
              </button>
            </div>
          </div>

          {showHistory && (
            <div className="card">
              <h3 className="font-semibold text-gray-700 dark:text-white mb-3">Repayment History</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 dark:bg-gray-700 text-gray-500 dark:text-gray-300 text-xs">
                    <tr>
                      <th className="text-left px-3 py-2">Type</th>
                      <th className="text-left px-3 py-2">#</th>
                      <th className="text-left px-3 py-2">Due Date</th>
                      <th className="text-left px-3 py-2">Amount</th>
                      <th className="text-left px-3 py-2">Status</th>
                      <th className="text-left px-3 py-2">Paid Date</th>
                      <th className="text-left px-3 py-2">Receipt</th>
                    </tr>
                  </thead>
                  <tbody>
                    {schedule.map((e) => (
                      <tr key={`emi-${e.id}`} className="border-t border-gray-100 dark:border-gray-700">
                        <td className="px-3 py-2"><span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">EMI PAYMENT</span></td>
                        <td className="px-3 py-2 text-gray-500">{e.installmentNumber}</td>
                        <td className="px-3 py-2 text-gray-700 dark:text-gray-200">{e.dueDate}</td>
                        <td className="px-3 py-2 text-gray-700 dark:text-gray-200">₹{e.amount}</td>
                        <td className="px-3 py-2"><span className={statusBadge[e.status]}>{e.status}</span></td>
                        <td className="px-3 py-2 text-gray-700 dark:text-gray-200">{e.paidDate || '-'}</td>
                        <td className="px-3 py-2 text-[10px] text-gray-400 font-mono">{e.receiptNumber || '-'}</td>
                      </tr>
                    ))}
                    {adjustments.map((a) => (
                      <tr key={`adj-${a.id}`} className="border-t border-amber-100 dark:border-gray-700 bg-amber-50/60 dark:bg-amber-900/10 align-top">
                        <td className="px-3 py-2"><span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 whitespace-nowrap">LOAN AMOUNT ADJUSTMENT</span></td>
                        <td className="px-3 py-2 text-[10px] text-gray-500 font-mono">{a.transactionId}</td>
                        <td className="px-3 py-2 text-gray-700 dark:text-gray-200 whitespace-nowrap">{new Date(a.adjustedAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</td>
                        <td className="px-3 py-2 text-gray-700 dark:text-gray-200 whitespace-nowrap">
                          ₹{a.previousAmount.toLocaleString('en-IN')} → ₹{a.updatedAmount.toLocaleString('en-IN')}
                        </td>
                        <td className="px-3 py-2">
                          <span className={`text-xs font-semibold ${a.difference >= 0 ? 'text-red-600' : 'text-brand-green-600'}`}>
                            {a.difference >= 0 ? '+' : '-'}₹{Math.abs(a.difference).toLocaleString('en-IN')}
                          </span>
                          <span className="block text-[10px] text-gray-400">EMIs left {a.previousRemainingEmis} → {a.newRemainingEmis}</span>
                        </td>
                        <td className="px-3 py-2 text-xs text-gray-600 dark:text-gray-300" colSpan={2}>
                          By {a.updatedBy || '-'}{a.remarks ? ` · ${a.remarks}` : ''}
                          <span className="block text-[10px] text-gray-400">{a.memberName} ({a.memberCode}) · Loan #{a.loanId}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* Update pending amount modal */}
      {showPendingModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-sm p-5">
            <h2 className="font-semibold text-gray-800 dark:text-white mb-4">Update Pending Loan Amount</h2>
            <form onSubmit={handleUpdatePending} className="space-y-4">
              <div>
                <label className="label-text">Pending Amount (₹)</label>
                <input type="number" className="input-field" value={pendingForm.amount}
                  onChange={(e) => setPendingForm((f) => ({ ...f, amount: e.target.value }))} required min={0} step="0.01" />
              </div>
              {Number(pendingForm.amount) >= 0 && pendingForm.amount !== '' && selectedLoan.emiAmount > 0 && (
                <p className="text-xs text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-700 rounded-lg px-3 py-2">
                  {Number(pendingForm.amount) === 0
                    ? 'No EMIs will remain - the loan will be closed.'
                    : `At ₹${selectedLoan.emiAmount.toLocaleString('en-IN')} per EMI: ${Math.ceil(Number(pendingForm.amount) / selectedLoan.emiAmount - 1e-9)} EMI(s) remaining, the last one ₹${(Math.round((Number(pendingForm.amount) - selectedLoan.emiAmount * (Math.ceil(Number(pendingForm.amount) / selectedLoan.emiAmount - 1e-9) - 1)) * 100) / 100).toLocaleString('en-IN')}. Paid EMIs are not changed.`}
                </p>
              )}
              <div>
                <label className="label-text">Reason (optional)</label>
                <textarea className="input-field" rows={2} value={pendingForm.reason}
                  onChange={(e) => setPendingForm((f) => ({ ...f, reason: e.target.value }))} placeholder="e.g. reconciliation, cash adjustment..." />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowPendingModal(false)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Update'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Close loan confirmation modal */}
      {showCloseModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-sm p-5">
            <h2 className="font-semibold text-gray-800 dark:text-white mb-2">Close This Loan?</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
              {selectedLoan?.remainingBalance > 0
                ? `This loan still has ₹${selectedLoan.remainingBalance.toLocaleString('en-IN')} pending. Closing will mark it CLOSED regardless.`
                : 'This loan is fully paid.'}
            </p>
            <textarea className="input-field mb-4" rows={2} value={closeReason} onChange={(e) => setCloseReason(e.target.value)}
              placeholder="Reason (optional)" />
            <div className="flex justify-end gap-3">
              <button onClick={() => setShowCloseModal(false)} className="btn-secondary">Cancel</button>
              <button onClick={handleCloseLoan} disabled={saving} className="btn-danger px-4 py-2">{saving ? 'Closing...' : 'Close Loan'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
