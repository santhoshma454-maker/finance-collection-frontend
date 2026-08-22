import React, { useEffect, useState } from 'react';
import { getMemberLedger } from '../api/paymentApi';
import { getLoans } from '../api/loanApi';

export default function MemberProfileModal({ member, onClose }) {
  const [ledger, setLedger] = useState([]);
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    Promise.all([getMemberLedger(member.id), getLoans(member.id)])
      .then(([ledgerData, loansData]) => {
        if (mounted) { setLedger(ledgerData); setLoans(loansData); }
      })
      .catch(() => {})
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [member.id]);

  const totalPaid = ledger.reduce((sum, p) => sum + (p.amount || 0), 0);

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-gray-700">
          <h2 className="font-semibold text-gray-800 dark:text-white">Member Profile</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <span className="material-icons">close</span>
          </button>
        </div>

        <div className="p-5 space-y-5">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-brand-blue-100 text-brand-blue-700 flex items-center justify-center text-2xl font-bold flex-shrink-0">
              {member.name?.[0]?.toUpperCase() || '?'}
            </div>
            <div>
              <p className="text-lg font-bold text-gray-800 dark:text-white">{member.name}</p>
              <p className="text-sm text-gray-400">{member.memberCode}</p>
              <span className={member.status === 'ACTIVE' ? 'badge-active' : 'badge-inactive'}>
                {member.status}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-gray-400 text-xs">Mobile Number</p>
              <p className="text-gray-800 dark:text-white font-medium">{member.mobileNumber || '-'}</p>
            </div>
            <div>
              <p className="text-gray-400 text-xs">Aadhaar Number</p>
              <p className="text-gray-800 dark:text-white font-medium">{member.aadhaarNumber || '-'}</p>
            </div>
            <div>
              <p className="text-gray-400 text-xs">Joining Date</p>
              <p className="text-gray-800 dark:text-white font-medium">{member.joiningDate || '-'}</p>
            </div>
            <div>
              <p className="text-gray-400 text-xs">Monthly Contribution</p>
              <p className="text-gray-800 dark:text-white font-medium">₹{member.monthlyAmount}</p>
            </div>
            <div className="col-span-2">
              <p className="text-gray-400 text-xs">Address</p>
              <p className="text-gray-800 dark:text-white font-medium">{member.address || '-'}</p>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-semibold text-gray-700 dark:text-white text-sm">Payment History</h3>
              <span className="text-xs text-gray-400">Total Paid: ₹{totalPaid.toLocaleString('en-IN')}</span>
            </div>
            {loading ? (
              <p className="text-sm text-gray-400">Loading...</p>
            ) : ledger.length === 0 ? (
              <p className="text-sm text-gray-400">No payments recorded yet.</p>
            ) : (
              <div className="border border-gray-100 dark:border-gray-700 rounded-lg overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 dark:bg-gray-700 text-gray-500 dark:text-gray-300 text-xs">
                    <tr>
                      <th className="text-left px-3 py-2">Month</th>
                      <th className="text-left px-3 py-2">Amount</th>
                      <th className="text-left px-3 py-2">Mode</th>
                      <th className="text-left px-3 py-2">Receipt</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ledger.map((p) => (
                      <tr key={p.id} className="border-t border-gray-100 dark:border-gray-700">
                        <td className="px-3 py-2 text-gray-700 dark:text-gray-200">{p.paymentMonth}</td>
                        <td className="px-3 py-2 text-gray-700 dark:text-gray-200">₹{p.amount}</td>
                        <td className="px-3 py-2 text-gray-700 dark:text-gray-200">{p.paymentMode}</td>
                        <td className="px-3 py-2 text-gray-400 text-xs">{p.receiptNumber}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          <div>
            <h3 className="font-semibold text-gray-700 dark:text-white text-sm mb-2">Loans</h3>
            {loading ? (
              <p className="text-sm text-gray-400">Loading...</p>
            ) : loans.length === 0 ? (
              <p className="text-sm text-gray-400">No loans taken.</p>
            ) : (
              <div className="space-y-2">
                {loans.map((l) => (
                  <div key={l.id} className="flex items-center justify-between px-3 py-2 rounded-lg border border-gray-100 dark:border-gray-700 text-sm">
                    <div>
                      <p className="text-gray-800 dark:text-white font-medium">₹{l.loanAmount.toLocaleString('en-IN')}</p>
                      <p className="text-xs text-gray-400">{l.loanDate} &middot; {l.installmentsPaid}/{l.numberOfInstallments} installments paid</p>
                    </div>
                    <div className="text-right">
                      <span className={l.status === 'ACTIVE' ? 'badge-active' : 'badge-inactive'}>{l.status}</span>
                      <p className="text-xs text-amber-600 mt-1">₹{l.remainingBalance.toLocaleString('en-IN')} left</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
