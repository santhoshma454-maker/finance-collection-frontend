import React, { useState, useEffect } from 'react';
import { getMembers } from '../api/memberApi';
import {
  downloadMonthlyCollectionReport,
  downloadPendingPaymentsReport,
  downloadLoanReport,
  downloadEmiCollectionReport,
  downloadInterestReport,
  downloadMemberLedgerReport,
  downloadCashBookReport,
} from '../api/reportApi';

function currentMonthStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

const REPORT_TYPES = [
  { key: 'monthly-collection', label: 'Monthly Collection Report', needs: 'month', icon: 'payments' },
  { key: 'pending-payments', label: 'Pending Payments Report', needs: 'month', icon: 'pending_actions' },
  { key: 'loans', label: 'Loan Report', needs: 'status', icon: 'account_balance' },
  { key: 'emi-collection', label: 'EMI Collection Report', needs: 'month', icon: 'request_quote' },
  { key: 'interest', label: 'Interest Report', needs: 'month', icon: 'trending_up' },
  { key: 'member-ledger', label: 'Member-wise Ledger', needs: 'member', icon: 'receipt_long' },
  { key: 'cashbook', label: 'Cash Book', needs: 'month', icon: 'account_balance_wallet' },
];

export default function Reports() {
  const [selected, setSelected] = useState(REPORT_TYPES[0]);
  const [month, setMonth] = useState(currentMonthStr());
  const [status, setStatus] = useState('ALL');
  const [memberId, setMemberId] = useState('');
  const [members, setMembers] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (selected.needs === 'member') {
      getMembers().then(setMembers).catch(() => {});
    }
  }, [selected]);

  const handleDownload = async (format) => {
    setError('');
    if (selected.needs === 'member' && !memberId) {
      setError('Please select a member first.');
      return;
    }
    setBusy(true);
    try {
      switch (selected.key) {
        case 'monthly-collection': await downloadMonthlyCollectionReport(month, format); break;
        case 'pending-payments': await downloadPendingPaymentsReport(month, format); break;
        case 'loans': await downloadLoanReport(status, format); break;
        case 'emi-collection': await downloadEmiCollectionReport(month, format); break;
        case 'interest': await downloadInterestReport(month, format); break;
        case 'member-ledger': await downloadMemberLedgerReport(memberId, format); break;
        case 'cashbook': await downloadCashBookReport(month, format); break;
        default: break;
      }
    } catch (err) {
      setError('Failed to generate report. Check that the backend is running.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white">Reports</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">Generate and export reports as Excel or PDF</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card lg:col-span-1">
          <h3 className="font-semibold text-gray-700 dark:text-white mb-3 text-sm">Report Type</h3>
          <div className="space-y-1">
            {REPORT_TYPES.map((r) => (
              <button
                key={r.key}
                onClick={() => setSelected(r)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left
                  ${selected.key === r.key
                    ? 'bg-brand-blue-600 text-white'
                    : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'}`}
              >
                <span className="material-icons text-lg">{r.icon}</span>
                {r.label}
              </button>
            ))}
          </div>
        </div>

        <div className="card lg:col-span-2">
          <h3 className="font-semibold text-gray-700 dark:text-white mb-4">{selected.label}</h3>

          {error && <div className="bg-red-50 text-red-600 text-sm px-3 py-2 rounded-lg mb-4">{error}</div>}

          <div className="space-y-4 max-w-sm">
            {selected.needs === 'month' && (
              <div>
                <label className="label-text">Month</label>
                <input type="month" className="input-field" value={month} onChange={(e) => setMonth(e.target.value)} />
              </div>
            )}

            {selected.needs === 'status' && (
              <div>
                <label className="label-text">Loan Status</label>
                <select className="input-field" value={status} onChange={(e) => setStatus(e.target.value)}>
                  <option value="ALL">All</option>
                  <option value="ACTIVE">Active</option>
                  <option value="CLOSED">Closed</option>
                </select>
              </div>
            )}

            {selected.needs === 'member' && (
              <div>
                <label className="label-text">Member</label>
                <select className="input-field" value={memberId} onChange={(e) => setMemberId(e.target.value)}>
                  <option value="">Select a member...</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>{m.name} ({m.memberCode})</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="flex gap-3 mt-6">
            <button onClick={() => handleDownload('excel')} disabled={busy} className="btn-success flex items-center gap-2">
              <span className="material-icons text-lg">grid_on</span> {busy ? 'Generating...' : 'Download Excel'}
            </button>
            <button onClick={() => handleDownload('pdf')} disabled={busy} className="btn-secondary flex items-center gap-2">
              <span className="material-icons text-lg">picture_as_pdf</span> {busy ? 'Generating...' : 'Download PDF'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
