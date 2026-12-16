import React, { useEffect, useState, useCallback } from 'react';
import MemberSearchBar from '../components/common/MemberSearchBar';
import ReceiptViewModal, { printReceiptNow } from '../components/common/ReceiptViewModal';
import { getReceiptHistory, getReceiptView } from '../api/receiptApi';
import { downloadReceiptSmart } from '../utils/receiptActions';

const typeBadgeColor = {
  'Payment Collection': 'bg-brand-blue-100 text-brand-blue-700',
  'Monthly Contribution': 'bg-brand-green-100 text-brand-green-700',
  'EMI Payment': 'bg-purple-100 text-purple-700',
  'Loan Disbursement': 'bg-amber-100 text-amber-700',
};

export default function ReceiptHistory() {
  const [search, setSearch] = useState('');
  const [month, setMonth] = useState('');
  const [exactDate, setExactDate] = useState('');
  const [paymentMode, setPaymentMode] = useState('ALL');
  const [member, setMember] = useState(null);

  const [receipts, setReceipts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [previewReceipt, setPreviewReceipt] = useState(null);
  const [actionBusy, setActionBusy] = useState(''); // receiptNumber currently being acted on

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (month) params.month = month;
      if (paymentMode !== 'ALL') params.paymentMode = paymentMode;
      if (member) params.memberId = member.id;
      const data = await getReceiptHistory(params);
      const filtered = exactDate ? data.filter((r) => r.date === exactDate) : data;
      setReceipts(filtered);
    } catch {
      setError('Failed to load receipt history. Check that the backend is running.');
    } finally {
      setLoading(false);
    }
  }, [search, month, paymentMode, member, exactDate]);

  useEffect(() => {
    const timeout = setTimeout(load, 300); // debounce search typing
    return () => clearTimeout(timeout);
  }, [load]);

  const handleViewOrPrint = async (receiptNumber, thenPrint) => {
    setActionBusy(receiptNumber);
    try {
      const data = await getReceiptView(receiptNumber);
      setPreviewReceipt(data);
      if (thenPrint) {
        setTimeout(() => printReceiptNow(), 200);
      }
    } catch {
      setError('Could not load that receipt.');
    } finally {
      setActionBusy('');
    }
  };

  const handleDownload = async (receiptNumber) => {
    setActionBusy(receiptNumber);
    try {
      await downloadReceiptSmart(receiptNumber);
    } catch {
      setError('Could not download that receipt.');
    } finally {
      setActionBusy('');
    }
  };

  const clearFilters = () => {
    setSearch('');
    setMonth('');
    setExactDate('');
    setPaymentMode('ALL');
    setMember(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white">Receipt History</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">View, reprint, or download any receipt ever generated</p>
      </div>

      <div className="card space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="lg:col-span-2">
            <label className="label-text">Search (Receipt Number or Member Name)</label>
            <div className="relative">
              <span className="material-icons absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg">search</span>
              <input className="input-field pl-9" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="e.g. COL-202607-123 or Ramesh" />
            </div>
          </div>
          <div>
            <label className="label-text">Month</label>
            <input type="month" className="input-field" value={month} onChange={(e) => setMonth(e.target.value)} />
          </div>
          <div>
            <label className="label-text">Exact Date</label>
            <input type="date" className="input-field" value={exactDate} onChange={(e) => setExactDate(e.target.value)} />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          <div>
            <label className="label-text">Payment Mode</label>
            <select className="input-field" value={paymentMode} onChange={(e) => setPaymentMode(e.target.value)}>
              <option value="ALL">All Modes</option>
              <option value="CASH">Cash</option>
              <option value="UPI">UPI</option>
              <option value="BANK">Bank Transfer</option>
            </select>
          </div>
          <div className="lg:col-span-2 relative">
            <label className="label-text">Member</label>
            {member ? (
              <div className="flex items-center justify-between input-field bg-gray-50 dark:bg-gray-700">
                <span>{member.name} ({member.memberCode})</span>
                <button type="button" onClick={() => setMember(null)} className="text-gray-400 hover:text-red-500">
                  <span className="material-icons text-base">close</span>
                </button>
              </div>
            ) : (
              <MemberSearchBar onSelect={setMember} placeholder="Filter by member..." />
            )}
          </div>
          <button onClick={clearFilters} className="btn-secondary text-sm">Clear Filters</button>
        </div>
      </div>

      {error && <div className="card text-red-600 text-sm">{error}</div>}

      <div className="card">
        {loading ? (
          <p className="text-sm text-gray-400 py-8 text-center">Loading receipts...</p>
        ) : receipts.length === 0 ? (
          <p className="text-sm text-gray-400 py-8 text-center">No receipts match your filters.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 dark:text-gray-400 text-xs uppercase border-b border-gray-100 dark:border-gray-700">
                  <th className="py-3 px-2">Receipt No</th>
                  <th className="py-3 px-2">Type</th>
                  <th className="py-3 px-2">Member</th>
                  <th className="py-3 px-2">Amount</th>
                  <th className="py-3 px-2">Date</th>
                  <th className="py-3 px-2">Mode</th>
                  <th className="py-3 px-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {receipts.map((r) => (
                  <tr key={r.receiptNumber} className="border-b border-gray-50 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/40">
                    <td className="py-3 px-2 font-mono text-xs text-gray-500">{r.receiptNumber}</td>
                    <td className="py-3 px-2">
                      <span className={`text-xs font-semibold px-2 py-1 rounded-full ${typeBadgeColor[r.receiptType] || 'bg-gray-100 text-gray-600'}`}>
                        {r.receiptType}
                      </span>
                    </td>
                    <td className="py-3 px-2">
                      <p className="font-medium text-gray-800 dark:text-white">{r.memberName}</p>
                      <p className="text-xs text-gray-400">{r.memberCode}</p>
                    </td>
                    <td className="py-3 px-2 font-medium text-gray-800 dark:text-white">₹{r.amount.toLocaleString('en-IN')}</td>
                    <td className="py-3 px-2 text-gray-600 dark:text-gray-300">{r.date}</td>
                    <td className="py-3 px-2 text-gray-600 dark:text-gray-300">{r.paymentMode}</td>
                    <td className="py-3 px-2">
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() => handleViewOrPrint(r.receiptNumber, false)}
                          disabled={actionBusy === r.receiptNumber}
                          title="View Receipt"
                          className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-600 disabled:opacity-50"
                        >
                          <span className="material-icons text-lg">visibility</span>
                        </button>
                        <button
                          onClick={() => handleViewOrPrint(r.receiptNumber, true)}
                          disabled={actionBusy === r.receiptNumber}
                          title="Reprint"
                          className="w-8 h-8 flex items-center justify-center rounded-lg text-brand-blue-600 hover:bg-brand-blue-50 dark:hover:bg-brand-blue-900/20 disabled:opacity-50"
                        >
                          <span className="material-icons text-lg">print</span>
                        </button>
                        <button
                          onClick={() => handleDownload(r.receiptNumber)}
                          disabled={actionBusy === r.receiptNumber}
                          title="Download PDF"
                          className="w-8 h-8 flex items-center justify-center rounded-lg text-brand-green-600 hover:bg-brand-green-50 dark:hover:bg-brand-green-900/20 disabled:opacity-50"
                        >
                          <span className="material-icons text-lg">download</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {previewReceipt && (
        <ReceiptViewModal data={previewReceipt} onClose={() => setPreviewReceipt(null)} />
      )}
    </div>
  );
}
