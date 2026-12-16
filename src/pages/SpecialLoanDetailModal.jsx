import React, { useEffect, useState, useCallback } from 'react';
import {
  getSpecialLoanSchedule, getSpecialLoanTransactions, paySpecialLoanInstallment,
  printSpecialLoanReceipt, downloadSpecialLoanReceipt,
} from '../api/specialLoanApi';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const today = () => new Date().toISOString().slice(0, 10);

const statusBadge = {
  PAID: 'badge-paid',
  PENDING: 'badge-pending',
  OVERDUE: 'bg-red-100 text-red-700 text-xs font-semibold px-2 py-1 rounded-full',
};

function ReceiptIcons({ loanId, emi }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async (fn) => {
    setBusy(true);
    setError('');
    try { await fn(); } catch (e) { setError(e.message); setTimeout(() => setError(''), 6000); } finally { setBusy(false); }
  };
  const cls = 'w-7 h-7 flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-600 disabled:opacity-40';
  return (
    <div className="relative flex items-center gap-1">
      <button disabled={busy} className={cls} title="View / Print Receipt" onClick={() => run(() => printSpecialLoanReceipt(loanId, emi.id))}>
        <span className="material-icons text-base">print</span>
      </button>
      <button disabled={busy} className={cls} title="Download Receipt" onClick={() => run(() => downloadSpecialLoanReceipt(loanId, emi.id, emi.receiptNumber))}>
        <span className="material-icons text-base">download</span>
      </button>
      {error && <div role="alert" className="absolute right-0 top-full mt-1 z-30 w-56 bg-red-50 text-red-700 border border-red-200 text-[11px] rounded-lg px-2 py-1.5 shadow">{error}</div>}
    </div>
  );
}

export default function SpecialLoanDetailModal({ loan, onClose, onChanged }) {
  const [schedule, setSchedule] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [payEmi, setPayEmi] = useState(null);
  const [pay, setPay] = useState({ paymentDate: today(), paymentMode: 'CASH', transactionReference: '', remarks: '' });
  const [paying, setPaying] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [s, h] = await Promise.all([getSpecialLoanSchedule(loan.id), getSpecialLoanTransactions(loan.id)]);
      setSchedule(s);
      setHistory(h);
    } catch {
      setError('Failed to load the special loan schedule');
    } finally {
      setLoading(false);
    }
  }, [loan.id]);

  useEffect(() => { load(); }, [load]);

  const nextPending = schedule.find((e) => e.status === 'PENDING');

  const submitPay = async (e) => {
    e.preventDefault();
    setPaying(true);
    setError('');
    try {
      await paySpecialLoanInstallment(loan.id, payEmi.id, {
        paymentDate: pay.paymentDate,
        paymentMode: pay.paymentMode,
        transactionReference: pay.transactionReference.trim() || null,
        remarks: pay.remarks.trim() || null,
      });
      setPayEmi(null);
      setPay({ paymentDate: today(), paymentMode: 'CASH', transactionReference: '', remarks: '' });
      await load();
      onChanged?.();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to record the payment');
    } finally {
      setPaying(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-gray-700">
          <div>
            <h2 className="font-semibold text-gray-800 dark:text-white">{loan.memberName}'s Special Loan</h2>
            <p className="text-xs text-gray-400">{loan.memberCode} · {loan.loanCode}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><span className="material-icons">close</span></button>
        </div>

        <div className="p-5 space-y-5">
          {error && <div className="bg-red-50 text-red-600 text-sm px-3 py-2 rounded-lg">{error}</div>}

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
            <div><p className="text-gray-400 text-xs">Loan Amount</p><p className="font-medium text-gray-800 dark:text-white">{inr(loan.loanAmount)}</p></div>
            <div><p className="text-gray-400 text-xs">Total Interest</p><p className="font-medium text-gray-800 dark:text-white">{inr(loan.totalInterest)}</p></div>
            <div><p className="text-gray-400 text-xs">Total Payable</p><p className="font-medium text-gray-800 dark:text-white">{inr(loan.totalPayable)}</p></div>
            <div><p className="text-gray-400 text-xs">EMI Amount</p><p className="font-medium text-gray-800 dark:text-white">{inr(loan.emiAmount)}</p></div>
            <div><p className="text-gray-400 text-xs">Amount Paid</p><p className="font-medium text-green-600">{inr(loan.totalPaid)}</p></div>
            <div><p className="text-gray-400 text-xs">Remaining Balance</p><p className="font-medium text-amber-600">{inr(loan.remainingBalance)}</p></div>
            <div><p className="text-gray-400 text-xs">Installments</p><p className="font-medium text-gray-800 dark:text-white">{loan.installmentsPaid} / {loan.numberOfInstallments} paid</p></div>
            <div><p className="text-gray-400 text-xs">Interest Rate</p><p className="font-medium text-gray-800 dark:text-white">{loan.interestRate} per ₹100 / month</p></div>
            <div>
              <p className="text-gray-400 text-xs">Status</p>
              <span className={loan.status === 'ACTIVE' ? 'badge-active' : 'badge-inactive'}>{loan.status}</span>
            </div>
          </div>

          {loan.remarks && (
            <div className="text-sm"><p className="text-gray-400 text-xs">Remarks</p><p className="text-gray-700 dark:text-gray-200">{loan.remarks}</p></div>
          )}

          <div className="border border-gray-100 dark:border-gray-700 rounded-lg p-3 text-sm">
            <h3 className="font-semibold text-gray-700 dark:text-white text-sm mb-2">Surety Person</h3>
            {loan.suretyMemberId ? (
              <div className="grid grid-cols-3 gap-3">
                <div><p className="text-gray-400 text-xs">Name</p><p className="font-medium text-gray-800 dark:text-white">{loan.suretyName}</p></div>
                <div><p className="text-gray-400 text-xs">Member ID</p><p className="font-medium text-gray-800 dark:text-white">{loan.suretyMemberCode}</p></div>
                <div><p className="text-gray-400 text-xs">Mobile</p><p className="font-medium text-gray-800 dark:text-white">{loan.suretyMobile || '-'}</p></div>
              </div>
            ) : <p className="text-gray-400">No surety</p>}
          </div>

          <div>
            <h3 className="font-semibold text-gray-700 dark:text-white text-sm mb-2">EMI Schedule</h3>
            {loading ? <p className="text-sm text-gray-400">Loading...</p> : (
              <div className="border border-gray-100 dark:border-gray-700 rounded-lg overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 dark:bg-gray-700 text-gray-500 dark:text-gray-300 text-xs">
                    <tr>
                      <th className="text-left px-3 py-2">#</th>
                      <th className="text-left px-3 py-2">Due Date</th>
                      <th className="text-left px-3 py-2">Amount</th>
                      <th className="text-left px-3 py-2">Status</th>
                      <th className="text-left px-3 py-2">Paid Date</th>
                      <th className="text-left px-3 py-2">Mode</th>
                      <th className="text-right px-3 py-2">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {schedule.map((e) => (
                      <tr key={e.id} className="border-t border-gray-100 dark:border-gray-700">
                        <td className="px-3 py-2 text-gray-500">{e.installmentNumber}</td>
                        <td className="px-3 py-2 text-gray-700 dark:text-gray-200">{e.dueDate}</td>
                        <td className="px-3 py-2 text-gray-700 dark:text-gray-200">{inr(e.amount)}</td>
                        <td className="px-3 py-2"><span className={statusBadge[e.status === 'PENDING' && e.overdue ? 'OVERDUE' : e.status]}>{e.status === 'PENDING' && e.overdue ? 'OVERDUE' : e.status}</span></td>
                        <td className="px-3 py-2 text-gray-700 dark:text-gray-200">{e.paidDate || '-'}</td>
                        <td className="px-3 py-2 text-gray-700 dark:text-gray-200">{e.paymentMode || '-'}</td>
                        <td className="px-3 py-2 text-right">
                          {e.status === 'PAID' && (
                            <div className="flex items-center justify-end gap-2">
                              <span className="text-[10px] text-gray-400 font-mono">{e.receiptNumber}</span>
                              <ReceiptIcons loanId={loan.id} emi={e} />
                            </div>
                          )}
                          {e.status === 'PENDING' && loan.status === 'ACTIVE' && nextPending?.id === e.id && (
                            <button className="btn-primary text-xs px-3 py-1" onClick={() => { setError(''); setPayEmi(e); }}>Pay</button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {payEmi && (
            <form onSubmit={submitPay} className="border border-brand-blue-100 dark:border-brand-blue-900/30 bg-brand-blue-50/40 dark:bg-brand-blue-900/10 rounded-lg p-4 space-y-3">
              <h3 className="font-semibold text-gray-700 dark:text-white text-sm">
                Pay Installment #{payEmi.installmentNumber} - {inr(payEmi.amount)}
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label-text">Payment Date *</label>
                  <input type="date" className="input-field" required min={loan.loanDate} value={pay.paymentDate}
                    onChange={(e) => setPay((p) => ({ ...p, paymentDate: e.target.value }))} />
                </div>
                <div>
                  <label className="label-text">Payment Mode *</label>
                  <select className="input-field" value={pay.paymentMode} onChange={(e) => setPay((p) => ({ ...p, paymentMode: e.target.value }))}>
                    <option value="CASH">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="BANK">Bank Transfer</option>
                  </select>
                </div>
              </div>
              {pay.paymentMode !== 'CASH' && (
                <div>
                  <label className="label-text">Transaction Reference</label>
                  <input className="input-field" maxLength={100} value={pay.transactionReference}
                    onChange={(e) => setPay((p) => ({ ...p, transactionReference: e.target.value }))} />
                </div>
              )}
              <div>
                <label className="label-text">Remarks</label>
                <input className="input-field" maxLength={255} value={pay.remarks} onChange={(e) => setPay((p) => ({ ...p, remarks: e.target.value }))} />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" className="btn-secondary text-sm" onClick={() => setPayEmi(null)}>Cancel</button>
                <button type="submit" disabled={paying} className="btn-success text-sm">{paying ? 'Saving...' : 'Confirm Payment'}</button>
              </div>
            </form>
          )}

          <div>
            <h3 className="font-semibold text-gray-700 dark:text-white text-sm mb-2">Transaction History</h3>
            {history.length === 0 ? <p className="text-sm text-gray-400">No transactions yet.</p> : (
              <div className="border border-gray-100 dark:border-gray-700 rounded-lg overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 dark:bg-gray-700 text-gray-500 dark:text-gray-300 text-xs">
                    <tr>
                      <th className="text-left px-3 py-2">Date</th>
                      <th className="text-left px-3 py-2">Type</th>
                      <th className="text-left px-3 py-2">Installment</th>
                      <th className="text-left px-3 py-2">Amount</th>
                      <th className="text-left px-3 py-2">Balance After</th>
                      <th className="text-left px-3 py-2">Receipt No</th>
                      <th className="text-left px-3 py-2">By</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((t) => (
                      <tr key={t.id} className="border-t border-gray-100 dark:border-gray-700">
                        <td className="px-3 py-2 text-gray-700 dark:text-gray-200">{t.transactionDate}</td>
                        <td className="px-3 py-2 text-gray-700 dark:text-gray-200">{t.type.replace('_', ' ')}</td>
                        <td className="px-3 py-2 text-gray-500">{t.installmentNumber ?? '-'}</td>
                        <td className="px-3 py-2 text-gray-700 dark:text-gray-200">{inr(t.amount)}</td>
                        <td className="px-3 py-2 text-amber-600">{t.balanceAfter == null ? '-' : inr(t.balanceAfter)}</td>
                        <td className="px-3 py-2 text-[11px] font-mono text-gray-500">{t.receiptNumber || '-'}</td>
                        <td className="px-3 py-2 text-gray-500">{t.performedBy || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
