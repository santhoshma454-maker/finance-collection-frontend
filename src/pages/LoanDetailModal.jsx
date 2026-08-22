import React, { useEffect, useState, useCallback } from 'react';
import { getEmiSchedule } from '../api/loanApi';
import { payEmi } from '../api/emiApi';
import ReceiptButtons from '../components/common/ReceiptButtons';

const statusBadge = {
  PAID: 'badge-paid',
  PENDING: 'badge-pending',
  OVERDUE: 'bg-red-100 text-red-700 text-xs font-semibold px-2 py-1 rounded-full',
};

export default function LoanDetailModal({ loan, onClose, onLoanUpdated }) {
  const [schedule, setSchedule] = useState([]);
  const [loading, setLoading] = useState(true);
  const [payTarget, setPayTarget] = useState(null);
  const [payForm, setPayForm] = useState({ paymentDate: new Date().toISOString().slice(0, 10), paymentMode: 'CASH' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    getEmiSchedule(loan.id)
      .then(setSchedule)
      .catch(() => setError('Failed to load EMI schedule'))
      .finally(() => setLoading(false));
  }, [loan.id]);

  useEffect(() => { load(); }, [load]);

  const handlePay = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await payEmi(payTarget.id, payForm);
      setPayTarget(null);
      load();
      onLoanUpdated?.();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to record EMI payment');
    } finally {
      setSaving(false);
    }
  };

  const paidCount = schedule.filter((e) => e.status === 'PAID').length;

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-gray-700">
          <div>
            <h2 className="font-semibold text-gray-800 dark:text-white">{loan.memberName}'s Loan</h2>
            <p className="text-xs text-gray-400">{loan.memberCode}</p>
          </div>
          <div className="flex items-center gap-2">
            <ReceiptButtons type="loan" id={loan.id} filename={`loan-receipt-${loan.receiptNumber}.pdf`} size="md" />
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
              <span className="material-icons">close</span>
            </button>
          </div>
        </div>

        <div className="p-5 space-y-5">
          {error && <div className="bg-red-50 text-red-600 text-sm px-3 py-2 rounded-lg">{error}</div>}

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
            <div><p className="text-gray-400 text-xs">Loan Amount</p><p className="font-medium text-gray-800 dark:text-white">₹{loan.loanAmount.toLocaleString('en-IN')}</p></div>
            <div><p className="text-gray-400 text-xs">Total Payable</p><p className="font-medium text-gray-800 dark:text-white">₹{loan.totalPayable.toLocaleString('en-IN')}</p></div>
            <div><p className="text-gray-400 text-xs">Remaining Balance</p><p className="font-medium text-amber-600">₹{loan.remainingBalance.toLocaleString('en-IN')}</p></div>
            <div><p className="text-gray-400 text-xs">EMI Amount</p><p className="font-medium text-gray-800 dark:text-white">₹{loan.emiAmount.toLocaleString('en-IN')}</p></div>
            <div><p className="text-gray-400 text-xs">Installments</p><p className="font-medium text-gray-800 dark:text-white">{paidCount} / {loan.numberOfInstallments} paid</p></div>
            <div>
              <p className="text-gray-400 text-xs">Status</p>
              <span className={loan.status === 'ACTIVE' ? 'badge-active' : 'badge-inactive'}>{loan.status}</span>
              {loan.hasOverdueEmi && <span className="ml-1 bg-red-100 text-red-700 text-xs font-semibold px-2 py-1 rounded-full">Overdue</span>}
            </div>
          </div>

          <div>
            <h3 className="font-semibold text-gray-700 dark:text-white text-sm mb-2">EMI Schedule</h3>
            {loading ? (
              <p className="text-sm text-gray-400">Loading...</p>
            ) : (
              <div className="border border-gray-100 dark:border-gray-700 rounded-lg overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 dark:bg-gray-700 text-gray-500 dark:text-gray-300 text-xs">
                    <tr>
                      <th className="text-left px-3 py-2">#</th>
                      <th className="text-left px-3 py-2">Due Date</th>
                      <th className="text-left px-3 py-2">Amount</th>
                      <th className="text-left px-3 py-2">Status</th>
                      <th className="text-right px-3 py-2">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {schedule.map((e) => (
                      <tr key={e.id} className="border-t border-gray-100 dark:border-gray-700">
                        <td className="px-3 py-2 text-gray-500">{e.installmentNumber}</td>
                        <td className="px-3 py-2 text-gray-700 dark:text-gray-200">{e.dueDate}</td>
                        <td className="px-3 py-2 text-gray-700 dark:text-gray-200">₹{e.amount}</td>
                        <td className="px-3 py-2"><span className={statusBadge[e.status]}>{e.status}</span></td>
                        <td className="px-3 py-2 text-right">
                          {e.status !== 'PAID' ? (
                            <button
                              onClick={() => { setPayTarget(e); setPayForm({ paymentDate: new Date().toISOString().slice(0, 10), paymentMode: 'CASH' }); }}
                              className="btn-success text-xs px-3 py-1.5"
                            >
                              Pay
                            </button>
                          ) : (
                            <div className="flex items-center justify-end gap-2">
                              <span className="text-[10px] text-gray-400 font-mono">{e.receiptNumber}</span>
                              <ReceiptButtons type="emi" id={e.id} filename={`emi-receipt-${e.receiptNumber}.pdf`} />
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {payTarget && (
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-sm p-5">
            <h2 className="font-semibold text-gray-800 dark:text-white mb-4">
              Pay Installment #{payTarget.installmentNumber} — ₹{payTarget.amount}
            </h2>
            <form onSubmit={handlePay} className="space-y-4">
              <div>
                <label className="label-text">Payment Date</label>
                <input type="date" className="input-field" value={payForm.paymentDate}
                  onChange={(e) => setPayForm((f) => ({ ...f, paymentDate: e.target.value }))} required />
              </div>
              <div>
                <label className="label-text">Payment Mode</label>
                <select className="input-field" value={payForm.paymentMode}
                  onChange={(e) => setPayForm((f) => ({ ...f, paymentMode: e.target.value }))}>
                  <option value="CASH">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="BANK">Bank Transfer</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setPayTarget(null)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Confirm Payment'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
