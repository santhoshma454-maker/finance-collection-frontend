import React, { useState } from 'react';
import MemberSearchBar from '../components/common/MemberSearchBar';
import { getMemberSummary, downloadMemberStatement } from '../api/memberApi';
import { markPayment } from '../api/paymentApi';
import { payEmi, getEmiReceipt } from '../api/emiApi';
import { collect } from '../api/collectionApi';
import ReceiptViewModal from '../components/common/ReceiptViewModal';

const statusBadge = {
  PAID: 'badge-paid',
  PENDING: 'badge-pending',
  OVERDUE: 'bg-red-100 text-red-700 text-xs font-semibold px-2 py-1 rounded-full',
};

function currentMonthStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export default function MemberSummary() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPayments, setShowPayments] = useState(false);
  const [showLoans, setShowLoans] = useState(false);

  const [modal, setModal] = useState(null); // 'contribution' | 'emi' | 'penalty'
  const [saving, setSaving] = useState(false);
  const [lastReceipt, setLastReceipt] = useState(null);
  const [showReceiptModal, setShowReceiptModal] = useState(false);

  const load = async (memberId) => {
    setLoading(true);
    setError('');
    try {
      const data = await getMemberSummary(memberId);
      setSummary(data);
    } catch {
      setError('Failed to load member summary.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectMember = (m) => {
    setLastReceipt(null);
    load(m.id);
  };

  const activeLoan = summary?.loans.find((l) => l.status === 'ACTIVE');
  const nextEmi = summary?.emiHistory.find((e) => e.status !== 'PAID');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white">Member Financial Summary</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">Complete financial picture for a single member</p>
      </div>

      <div className="card">
        <MemberSearchBar onSelect={handleSelectMember} />
      </div>

      {error && <div className="card text-red-600 text-sm">{error}</div>}
      {loading && <p className="text-sm text-gray-400">Loading...</p>}

      {summary && !loading && (
        <>
          {/* Profile */}
          <div className="card">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-brand-blue-100 text-brand-blue-700 flex items-center justify-center text-xl font-bold flex-shrink-0">
                  {summary.memberName?.[0]?.toUpperCase() || '?'}
                </div>
                <div>
                  <p className="font-bold text-gray-800 dark:text-white">{summary.memberName}</p>
                  <p className="text-xs text-gray-400">{summary.memberCode} &middot; {summary.mobileNumber || 'No mobile'} &middot; Joined {summary.joiningDate}</p>
                  <span className={summary.status === 'ACTIVE' ? 'badge-active' : 'badge-inactive'}>{summary.status}</span>
                </div>
              </div>
            </div>
          </div>

          {/* A. Monthly contribution summary - savings only */}
          <div>
            <h3 className="font-semibold text-gray-700 dark:text-white mb-2 flex items-center gap-2">
              <span className="material-icons text-brand-green-600 text-lg">savings</span> Monthly Contribution Summary
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              <div className="card">
                <p className="text-xs text-gray-400">Monthly Contribution Amount</p>
                <p className="text-lg font-bold text-gray-800 dark:text-white">₹{summary.monthlyAmount.toLocaleString('en-IN')}</p>
                <span className={summary.currentMonthPaid ? 'badge-paid' : 'badge-pending'}>
                  {summary.currentMonthPaid ? 'Paid' : 'Pending'} ({summary.currentMonth})
                </span>
              </div>
              <div className="card">
                <p className="text-xs text-gray-400">Total Contributions Paid</p>
                <p className="text-lg font-bold text-brand-green-600">₹{summary.totalContributionsPaid.toLocaleString('en-IN')}</p>
              </div>
              <div className="card">
                <p className="text-xs text-gray-400">Pending Contributions</p>
                <p className="text-lg font-bold text-amber-600">₹{summary.pendingContributionAmount.toLocaleString('en-IN')}</p>
              </div>
              <div className="card">
                <p className="text-xs text-gray-400">Last Contribution Payment</p>
                <p className="text-lg font-bold text-gray-800 dark:text-white">{summary.lastPaymentDate || '-'}</p>
              </div>
              <div className="card">
                <p className="text-xs text-gray-400">Next Contribution Due</p>
                <p className="text-lg font-bold text-gray-800 dark:text-white">{summary.nextContributionDueDate}</p>
              </div>
            </div>
          </div>

          {/* B. Loan summary - loan and EMI only; contributions never enter these figures */}
          <div>
            <h3 className="font-semibold text-gray-700 dark:text-white mb-2 flex items-center gap-2">
              <span className="material-icons text-brand-blue-600 text-lg">account_balance</span> Loan Summary
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              <div className="card">
                <p className="text-xs text-gray-400">Total Loan Amount</p>
                <p className="text-lg font-bold text-gray-800 dark:text-white">₹{summary.totalLoanAmount.toLocaleString('en-IN')}</p>
              </div>
              <div className="card">
                <p className="text-xs text-gray-400">Total Payable Amount</p>
                <p className="text-lg font-bold text-gray-800 dark:text-white">₹{summary.totalPayableAmount.toLocaleString('en-IN')}</p>
              </div>
              <div className="card">
                <p className="text-xs text-gray-400">Total EMI Amount</p>
                <p className="text-lg font-bold text-gray-800 dark:text-white">₹{summary.totalEmiAmount.toLocaleString('en-IN')}</p>
              </div>
              <div className="card">
                <p className="text-xs text-gray-400">Total Loan Amount Paid</p>
                <p className="text-lg font-bold text-brand-green-600">₹{summary.totalLoanAmountPaid.toLocaleString('en-IN')}</p>
              </div>
              <div className="card">
                <p className="text-xs text-gray-400">Pending Loan Amount</p>
                <p className="text-lg font-bold text-amber-600">₹{summary.totalPendingLoanAmount.toLocaleString('en-IN')}</p>
              </div>
              <div className="card">
                <p className="text-xs text-gray-400">EMI Installments Paid</p>
                <p className="text-lg font-bold text-gray-800 dark:text-white">{summary.emiInstallmentsPaid}</p>
              </div>
              <div className="card">
                <p className="text-xs text-gray-400">Remaining EMI Installments</p>
                <p className="text-lg font-bold text-gray-800 dark:text-white">{summary.remainingEmiInstallments}</p>
              </div>
              <div className="card">
                <p className="text-xs text-gray-400">Next EMI Due Date</p>
                <p className="text-lg font-bold text-gray-800 dark:text-white">{summary.nextEmiDueDate || '-'}</p>
              </div>
            </div>
          </div>

          <div className="card flex items-center justify-between">
            <p className="text-xs text-gray-400">Total Penalty Amount (separate from contributions and loan EMI)</p>
            <p className="text-lg font-bold text-red-600">₹{summary.totalPenaltyAmount.toLocaleString('en-IN')}</p>
          </div>

          {/* Action buttons */}
          <div className="card">
            <h3 className="font-semibold text-gray-700 dark:text-white mb-3">Quick Actions</h3>
            <div className="flex flex-wrap gap-3">
              <button disabled={summary.currentMonthPaid} onClick={() => setModal('contribution')}
                className="btn-success flex items-center gap-2 text-sm disabled:opacity-50">
                <span className="material-icons text-lg">payments</span> Collect Monthly Contribution
              </button>
              <button disabled={!nextEmi} onClick={() => setModal('emi')}
                className="btn-success flex items-center gap-2 text-sm disabled:opacity-50">
                <span className="material-icons text-lg">request_quote</span> Collect EMI
              </button>
              <button onClick={() => setModal('penalty')} className="btn-secondary flex items-center gap-2 text-sm">
                <span className="material-icons text-lg">gavel</span> Add Penalty
              </button>
              <button onClick={() => setShowPayments((s) => !s)} className="btn-secondary flex items-center gap-2 text-sm">
                <span className="material-icons text-lg">receipt_long</span> {showPayments ? 'Hide' : 'View'} Contribution History
              </button>
              <button onClick={() => setShowLoans((s) => !s)} className="btn-secondary flex items-center gap-2 text-sm">
                <span className="material-icons text-lg">account_balance</span> {showLoans ? 'Hide' : 'View'} Loan Repayment History
              </button>
              <button onClick={() => downloadMemberStatement(summary.memberId, 'pdf')} className="btn-secondary flex items-center gap-2 text-sm">
                <span className="material-icons text-lg">picture_as_pdf</span> Statement (PDF)
              </button>
              <button onClick={() => downloadMemberStatement(summary.memberId, 'excel')} className="btn-secondary flex items-center gap-2 text-sm">
                <span className="material-icons text-lg">grid_on</span> Statement (Excel)
              </button>
            </div>
          </div>

          {lastReceipt && (
            <div className="card bg-brand-green-50 dark:bg-brand-green-900/10 border-brand-green-100 dark:border-brand-green-900/30 flex items-center justify-between flex-wrap gap-3">
              <p className="text-sm text-brand-green-700">Payment recorded &middot; Receipt {lastReceipt}</p>
              <button onClick={() => setShowReceiptModal(true)} className="btn-success text-xs px-3 py-1.5 flex items-center gap-1">
                <span className="material-icons text-sm">visibility</span> View / Print Receipt
              </button>
            </div>
          )}

          {/* Payment history */}
          {showPayments && (
            <div className="card">
              <h3 className="font-semibold text-gray-700 dark:text-white mb-3">Contribution Payment History</h3>
              {summary.paymentHistory.length === 0 ? (
                <p className="text-sm text-gray-400">No contributions recorded yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 dark:bg-gray-700 text-gray-500 dark:text-gray-300 text-xs">
                      <tr>
                        <th className="text-left px-3 py-2">Month</th>
                        <th className="text-left px-3 py-2">Amount</th>
                        <th className="text-left px-3 py-2">Date</th>
                        <th className="text-left px-3 py-2">Mode</th>
                        <th className="text-left px-3 py-2">Receipt</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summary.paymentHistory.map((p) => (
                        <tr key={p.id} className="border-t border-gray-100 dark:border-gray-700">
                          <td className="px-3 py-2 text-gray-700 dark:text-gray-200">{p.paymentMonth}</td>
                          <td className="px-3 py-2 text-gray-700 dark:text-gray-200">₹{p.amount}</td>
                          <td className="px-3 py-2 text-gray-700 dark:text-gray-200">{p.paymentDate}</td>
                          <td className="px-3 py-2 text-gray-700 dark:text-gray-200">{p.paymentMode}</td>
                          <td className="px-3 py-2 text-[10px] text-gray-400 font-mono">{p.receiptNumber}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Loan + EMI history */}
          {showLoans && (
            <div className="card">
              <h3 className="font-semibold text-gray-700 dark:text-white mb-3">Loan Repayment History</h3>
              {summary.loans.length === 0 ? (
                <p className="text-sm text-gray-400">No loans on record.</p>
              ) : (
                <div className="space-y-2 mb-5">
                  {summary.loans.map((l) => (
                    <div key={l.id} className="flex items-center justify-between px-3 py-2 rounded-lg border border-gray-100 dark:border-gray-700 text-sm">
                      <div>
                        <p className="font-medium text-gray-800 dark:text-white">₹{l.loanAmount.toLocaleString('en-IN')}</p>
                        <p className="text-xs text-gray-400">{l.loanDate} &middot; {l.installmentsPaid}/{l.numberOfInstallments} paid</p>
                      </div>
                      <div className="text-right">
                        <span className={l.status === 'ACTIVE' ? 'badge-active' : 'badge-inactive'}>{l.status}</span>
                        <p className="text-xs text-amber-600 mt-1">₹{l.remainingBalance.toLocaleString('en-IN')} left</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <h4 className="font-semibold text-gray-700 dark:text-white text-sm mb-2">EMI History</h4>
              {summary.emiHistory.length === 0 ? (
                <p className="text-sm text-gray-400">No EMI installments yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 dark:bg-gray-700 text-gray-500 dark:text-gray-300 text-xs">
                      <tr>
                        <th className="text-left px-3 py-2">#</th>
                        <th className="text-left px-3 py-2">Due Date</th>
                        <th className="text-left px-3 py-2">Amount</th>
                        <th className="text-left px-3 py-2">Status</th>
                        <th className="text-left px-3 py-2">Paid Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summary.emiHistory.map((e) => (
                        <tr key={e.id} className="border-t border-gray-100 dark:border-gray-700">
                          <td className="px-3 py-2 text-gray-500">{e.installmentNumber}</td>
                          <td className="px-3 py-2 text-gray-700 dark:text-gray-200">{e.dueDate}</td>
                          <td className="px-3 py-2 text-gray-700 dark:text-gray-200">₹{e.amount}</td>
                          <td className="px-3 py-2"><span className={statusBadge[e.status]}>{e.status}</span></td>
                          <td className="px-3 py-2 text-gray-700 dark:text-gray-200">{e.paidDate || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {modal === 'contribution' && summary && (
        <ContributionModal
          summary={summary}
          onClose={() => setModal(null)}
          onDone={(receiptNumber) => { setModal(null); setLastReceipt(receiptNumber); load(summary.memberId); }}
        />
      )}
      {modal === 'emi' && nextEmi && (
        <EmiModal
          emi={nextEmi}
          onClose={() => setModal(null)}
          onDone={(receiptNumber) => { setModal(null); setLastReceipt(receiptNumber); load(summary.memberId); }}
        />
      )}
      {modal === 'penalty' && summary && (
        <PenaltyModal
          summary={summary}
          onClose={() => setModal(null)}
          onDone={(receiptNumber) => { setModal(null); setLastReceipt(receiptNumber); load(summary.memberId); }}
        />
      )}

      {showReceiptModal && lastReceipt && (
        <ReceiptViewModal receiptNumber={lastReceipt} onClose={() => setShowReceiptModal(false)} />
      )}
    </div>
  );
}

function ContributionModal({ summary, onClose, onDone }) {
  const [amount, setAmount] = useState(summary.monthlyAmount);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [mode, setMode] = useState('CASH');
  const [transactionReference, setTransactionReference] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await markPayment({
        memberId: summary.memberId,
        paymentMonth: currentMonthStr(),
        amount: Number(amount),
        paymentDate: date,
        paymentMode: mode,
        transactionReference: mode !== 'CASH' ? transactionReference : null,
      });
      onDone(res.receiptNumber);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to record payment');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-sm p-5">
        <h2 className="font-semibold text-gray-800 dark:text-white mb-4">Collect Monthly Contribution</h2>
        {error && <div className="bg-red-50 text-red-600 text-sm px-3 py-2 rounded-lg mb-3">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label-text">Amount (₹)</label>
            <input type="number" className="input-field" value={amount} onChange={(e) => setAmount(e.target.value)} required min={1} step="0.01" />
          </div>
          <div>
            <label className="label-text">Payment Date</label>
            <input type="date" className="input-field" value={date} onChange={(e) => setDate(e.target.value)} required />
          </div>
          <div>
            <label className="label-text">Payment Mode</label>
            <select className="input-field" value={mode} onChange={(e) => setMode(e.target.value)}>
              <option value="CASH">Cash</option>
              <option value="UPI">UPI</option>
              <option value="BANK">Bank Transfer</option>
            </select>
          </div>
          {mode !== 'CASH' && (
            <div>
              <label className="label-text">Transaction / Reference Number</label>
              <input className="input-field" value={transactionReference} onChange={(e) => setTransactionReference(e.target.value)}
                placeholder={mode === 'UPI' ? 'e.g. UPI transaction ID' : 'e.g. Bank UTR / reference number'} />
            </div>
          )}
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Confirm'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function EmiModal({ emi, onClose, onDone }) {
  const [amount, setAmount] = useState(emi.amount);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [mode, setMode] = useState('CASH');
  const [transactionReference, setTransactionReference] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await payEmi(emi.id, {
        paymentDate: date,
        paymentMode: mode,
        amount: Number(amount) !== emi.amount ? Number(amount) : undefined,
        transactionReference: mode !== 'CASH' ? transactionReference : null,
      });
      onDone(res.receiptNumber);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to record EMI payment');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-sm p-5">
        <h2 className="font-semibold text-gray-800 dark:text-white mb-4">Collect EMI - Installment #{emi.installmentNumber}</h2>
        {error && <div className="bg-red-50 text-red-600 text-sm px-3 py-2 rounded-lg mb-3">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label-text">Amount (₹)</label>
            <input type="number" className="input-field" value={amount} onChange={(e) => setAmount(e.target.value)} required min={1} step="0.01" />
          </div>
          <div>
            <label className="label-text">Payment Date</label>
            <input type="date" className="input-field" value={date} onChange={(e) => setDate(e.target.value)} required />
          </div>
          <div>
            <label className="label-text">Payment Mode</label>
            <select className="input-field" value={mode} onChange={(e) => setMode(e.target.value)}>
              <option value="CASH">Cash</option>
              <option value="UPI">UPI</option>
              <option value="BANK">Bank Transfer</option>
            </select>
          </div>
          {mode !== 'CASH' && (
            <div>
              <label className="label-text">Transaction / Reference Number</label>
              <input className="input-field" value={transactionReference} onChange={(e) => setTransactionReference(e.target.value)}
                placeholder={mode === 'UPI' ? 'e.g. UPI transaction ID' : 'e.g. Bank UTR / reference number'} />
            </div>
          )}
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Confirm'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function PenaltyModal({ summary, onClose, onDone }) {
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [remarks, setRemarks] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [mode, setMode] = useState('CASH');
  const [transactionReference, setTransactionReference] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await collect({
        memberId: summary.memberId,
        paymentDate: date,
        paymentMode: mode,
        penaltyAmount: Number(amount),
        penaltyReason: reason,
        penaltyRemarks: remarks,
        transactionReference: mode !== 'CASH' ? transactionReference : null,
      });
      onDone(res.receiptNumber);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add penalty');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-sm p-5">
        <h2 className="font-semibold text-gray-800 dark:text-white mb-4">Add Penalty</h2>
        {error && <div className="bg-red-50 text-red-600 text-sm px-3 py-2 rounded-lg mb-3">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label-text">Penalty Amount (₹)</label>
            <input type="number" className="input-field" value={amount} onChange={(e) => setAmount(e.target.value)} required min={1} step="0.01" />
          </div>
          <div>
            <label className="label-text">Reason</label>
            <input className="input-field" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Late payment" required />
          </div>
          <div>
            <label className="label-text">Remarks</label>
            <textarea className="input-field" rows={2} value={remarks} onChange={(e) => setRemarks(e.target.value)} />
          </div>
          <div>
            <label className="label-text">Date</label>
            <input type="date" className="input-field" value={date} onChange={(e) => setDate(e.target.value)} required />
          </div>
          <div>
            <label className="label-text">Payment Mode</label>
            <select className="input-field" value={mode} onChange={(e) => setMode(e.target.value)}>
              <option value="CASH">Cash</option>
              <option value="UPI">UPI</option>
              <option value="BANK">Bank Transfer</option>
            </select>
          </div>
          {mode !== 'CASH' && (
            <div>
              <label className="label-text">Transaction / Reference Number</label>
              <input className="input-field" value={transactionReference} onChange={(e) => setTransactionReference(e.target.value)}
                placeholder={mode === 'UPI' ? 'e.g. UPI transaction ID' : 'e.g. Bank UTR / reference number'} />
              {summary.penalties.length > 0 && (
                <>
                  <h4 className="font-semibold text-gray-700 dark:text-white text-sm mt-5 mb-2">Penalty History</h4>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50 dark:bg-gray-700 text-gray-500 dark:text-gray-300 text-xs">
                        <tr>
                          <th className="text-left px-3 py-2">Date</th>
                          <th className="text-left px-3 py-2">Reason</th>
                          <th className="text-left px-3 py-2">Amount</th>
                          <th className="text-left px-3 py-2">Receipt</th>
                        </tr>
                      </thead>
                      <tbody>
                        {summary.penalties.map((p) => (
                          <tr key={p.id} className="border-t border-gray-100 dark:border-gray-700">
                            <td className="px-3 py-2 text-gray-700 dark:text-gray-200">{p.penaltyDate}</td>
                            <td className="px-3 py-2 text-gray-700 dark:text-gray-200">{p.reason}</td>
                            <td className="px-3 py-2 text-red-600">₹{p.amount}</td>
                            <td className="px-3 py-2 text-[10px] text-gray-400 font-mono">{p.receiptNumber}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          )}
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Confirm'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
