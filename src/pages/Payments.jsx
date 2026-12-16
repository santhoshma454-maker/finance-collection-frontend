import React, { useEffect, useState, useCallback } from 'react';
import { getPaidMembers, getPendingMembers, getMonthlySummary } from '../api/paymentApi';
import ReceiptButtons from '../components/common/ReceiptButtons';

function currentMonthStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export default function Payments() {
  const [month, setMonth] = useState(currentMonthStr());
  const [paid, setPaid] = useState([]);
  const [pending, setPending] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [paidData, pendingData, summaryData] = await Promise.all([
        getPaidMembers(month),
        getPendingMembers(month),
        getMonthlySummary(month),
      ]);
      setPaid(paidData);
      setPending(pendingData);
      setSummary(summaryData);
    } catch {
      setError('Failed to load payment data. Check that the backend is running.');
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white">Monthly Payments</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">Track and collect the ₹500 monthly contribution</p>
        </div>
        <input
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="input-field sm:w-48"
        />
      </div>

      {error && <div className="card text-red-600 text-sm">{error}</div>}

      {summary && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="card">
            <p className="text-xs text-gray-400">Total Collected</p>
            <p className="text-lg font-bold text-gray-800 dark:text-white">₹{summary.totalCollected.toLocaleString('en-IN')}</p>
          </div>
          <div className="card">
            <p className="text-xs text-gray-400">Paid Members</p>
            <p className="text-lg font-bold text-brand-green-600">{summary.paidCount}</p>
          </div>
          <div className="card">
            <p className="text-xs text-gray-400">Pending Members</p>
            <p className="text-lg font-bold text-amber-600">{summary.pendingCount}</p>
          </div>
          <div className="card">
            <p className="text-xs text-gray-400">Active Members</p>
            <p className="text-lg font-bold text-gray-800 dark:text-white">{summary.activeMembers}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending */}
        <div className="card">
          <h3 className="font-semibold text-gray-700 dark:text-white mb-4 flex items-center gap-2">
            <span className="material-icons text-amber-500 text-lg">pending_actions</span>
            Pending Payment ({pending.length})
          </h3>
          {loading ? (
            <p className="text-sm text-gray-400">Loading...</p>
          ) : pending.length === 0 ? (
            <p className="text-sm text-gray-400 py-4 text-center">Everyone has paid for this month 🎉</p>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {pending.map((m) => (
                <div key={m.memberId} className="flex items-center justify-between px-3 py-2 rounded-lg border border-gray-100 dark:border-gray-700">
                  <div>
                    <p className="text-sm font-medium text-gray-800 dark:text-white">{m.name}</p>
                    <p className="text-xs text-gray-400">{m.memberCode} &middot; {m.mobileNumber}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Paid */}
        <div className="card">
          <h3 className="font-semibold text-gray-700 dark:text-white mb-4 flex items-center gap-2">
            <span className="material-icons text-brand-green-600 text-lg">task_alt</span>
            Paid Members ({paid.length})
          </h3>
          {loading ? (
            <p className="text-sm text-gray-400">Loading...</p>
          ) : paid.length === 0 ? (
            <p className="text-sm text-gray-400 py-4 text-center">No payments recorded yet for this month.</p>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {paid.map((p) => (
                <div key={p.id} className="flex items-center justify-between px-3 py-2 rounded-lg border border-gray-100 dark:border-gray-700">
                  <div>
                    <p className="text-sm font-medium text-gray-800 dark:text-white">{p.memberName}</p>
                    <p className="text-xs text-gray-400">{p.memberCode} &middot; {p.paymentMode} &middot; {p.paymentDate}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p className="text-sm font-semibold text-brand-green-600">₹{p.amount}</p>
                      <p className="text-[10px] text-gray-400 font-mono">{p.receiptNumber}</p>
                    </div>
                    <ReceiptButtons type="payment" id={p.id} filename={`receipt-${p.receiptNumber}.pdf`} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
