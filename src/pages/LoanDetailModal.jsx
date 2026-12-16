import React, { useEffect, useState, useCallback } from 'react';
import { getEmiSchedule, updateSurety, saveLoanStatementPdf } from '../api/loanApi';
import { blobErrorMessage } from '../api/receiptApi';
import { printLoanStatement } from '../utils/printLoanStatement';
import SuretyPicker from '../components/common/SuretyPicker';
import ReceiptButtons from '../components/common/ReceiptButtons';

const statusBadge = {
  PAID: 'badge-paid',
  PENDING: 'badge-pending',
  OVERDUE: 'bg-red-100 text-red-700 text-xs font-semibold px-2 py-1 rounded-full',
};

export default function LoanDetailModal({ loan, onClose, onLoanUpdated }) {
  const [schedule, setSchedule] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  // Surety shown here is local state so it refreshes right after a change
  const [surety, setSurety] = useState({
    id: loan.suretyMemberId, name: loan.suretyName, code: loan.suretyMemberCode, mobile: loan.suretyMobile,
  });
  const [editingSurety, setEditingSurety] = useState(false);
  const [newSuretyId, setNewSuretyId] = useState(loan.suretyMemberId || null);
  const [savingSurety, setSavingSurety] = useState(false);

  const handleSaveSurety = async () => {
    setSavingSurety(true);
    setError('');
    try {
      const updated = await updateSurety(loan.id, newSuretyId);
      setSurety({ id: updated.suretyMemberId, name: updated.suretyName, code: updated.suretyMemberCode, mobile: updated.suretyMobile });
      setEditingSurety(false);
      onLoanUpdated?.();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update surety');
    } finally {
      setSavingSurety(false);
    }
  };

  const load = useCallback(() => {
    setLoading(true);
    getEmiSchedule(loan.id)
      .then(setSchedule)
      .catch(() => setError('Failed to load EMI schedule'))
      .finally(() => setLoading(false));
  }, [loan.id]);

  useEffect(() => { load(); }, [load]);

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
            <ReceiptButtons
              size="md"
              onPrint={() => printLoanStatement(loan.id).catch((e) => { throw new Error(e?.response?.data?.message || 'Could not prepare the loan statement.'); })}
              onDownload={() => saveLoanStatementPdf(loan.id, `loan-statement-${loan.id}.pdf`).catch(async (e) => { throw new Error(await blobErrorMessage(e, 'Could not generate the loan statement.')); })}
            />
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

          <div className="border border-gray-100 dark:border-gray-700 rounded-lg p-3 text-sm">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-semibold text-gray-700 dark:text-white text-sm">Surety Person</h3>
              {loan.status === 'ACTIVE' && !editingSurety && (
                <button className="text-brand-blue-600 text-xs hover:underline"
                  onClick={() => { setNewSuretyId(surety.id || null); setEditingSurety(true); }}>
                  {surety.id ? 'Change' : 'Add'}
                </button>
              )}
            </div>
            {editingSurety ? (
              <div className="space-y-3">
                <SuretyPicker value={newSuretyId} loanId={loan.id} onChange={setNewSuretyId} />
                <div className="flex justify-end gap-2">
                  <button className="btn-secondary text-xs px-3 py-1.5" onClick={() => setEditingSurety(false)}>Cancel</button>
                  <button className="btn-primary text-xs px-3 py-1.5" disabled={savingSurety} onClick={handleSaveSurety}>
                    {savingSurety ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </div>
            ) : surety.id ? (
              <div className="grid grid-cols-3 gap-3">
                <div><p className="text-gray-400 text-xs">Name</p><p className="font-medium text-gray-800 dark:text-white">{surety.name}</p></div>
                <div><p className="text-gray-400 text-xs">Member ID</p><p className="font-medium text-gray-800 dark:text-white">{surety.code}</p></div>
                <div><p className="text-gray-400 text-xs">Mobile</p><p className="font-medium text-gray-800 dark:text-white">{surety.mobile || '-'}</p></div>
              </div>
            ) : (
              <p className="text-gray-400">No surety</p>
            )}
            {loan.status !== 'ACTIVE' && surety.id && (
              <p className="text-[11px] text-gray-400 mt-2">Loan closed - surety released and kept here for history.</p>
            )}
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
                          {e.status === 'PAID' && (
                            <div className="flex items-center justify-end gap-2">
                              <span className="text-[10px] text-gray-400 font-mono">{e.receiptNumber}</span>
                              <ReceiptButtons type="emi" id={e.id} filename={`emi-receipt-${e.receiptNumber || `${loan.id}-${e.installmentNumber}`}.pdf`} onDone={load} />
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
    </div>
  );
}
