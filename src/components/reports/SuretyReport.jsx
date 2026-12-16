import React, { useEffect, useState, useCallback } from 'react';
import {
  getAvailableSureties, searchSuretyDetails, getSuretyHistory,
  downloadAvailableSuretyReport, downloadSuretyHistoryReport,
} from '../../api/reportApi';

const TABS = [
  { key: 'available', label: 'Available Surety Persons' },
  { key: 'search', label: 'Search Surety Details' },
  { key: 'history', label: 'Assignment History' },
];

const money = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

function StatusBadge({ status }) {
  const cls = status === 'AVAILABLE'
    ? 'bg-brand-green-100 text-brand-green-700'
    : status === 'ALREADY ASSIGNED' ? 'bg-amber-100 text-amber-800' : 'bg-gray-100 text-gray-600';
  return <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap ${cls}`}>{status}</span>;
}

function ExportButtons({ onExport, busy }) {
  return (
    <div className="flex gap-2">
      <button onClick={() => onExport('excel')} disabled={busy} className="btn-success flex items-center gap-1 text-xs px-3 py-1.5">
        <span className="material-icons text-base">grid_on</span> Download Excel
      </button>
      <button onClick={() => onExport('pdf')} disabled={busy} className="btn-secondary flex items-center gap-1 text-xs px-3 py-1.5">
        <span className="material-icons text-base">picture_as_pdf</span> Download PDF
      </button>
    </div>
  );
}

function Th({ children }) {
  return <th className="text-left px-3 py-2 whitespace-nowrap">{children}</th>;
}

export default function SuretyReport() {
  const [tab, setTab] = useState('available');
  const [available, setAvailable] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null); // null = not searched yet
  const [selected, setSelected] = useState(null);

  const loadTab = useCallback(async (key) => {
    setError('');
    setLoading(true);
    try {
      if (key === 'available') setAvailable(await getAvailableSureties());
      if (key === 'history') setHistory(await getSuretyHistory());
    } catch {
      setError('Failed to load surety data.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Always read fresh from the database when a tab is opened, so availability is current
  useEffect(() => { if (tab !== 'search') loadTab(tab); }, [tab, loadTab]);

  const exportWith = async (fn, format) => {
    setBusy(true);
    setError('');
    try { await fn(format); } catch { setError('Export failed. Check that the backend is running.'); } finally { setBusy(false); }
  };

  const runSearch = async (e) => {
    e?.preventDefault();
    if (!query.trim()) return;
    setError('');
    setLoading(true);
    try {
      const data = await searchSuretyDetails(query.trim());
      setResults(data);
      setSelected(data.length === 1 ? data[0] : null);
    } catch {
      setError('Search failed.');
    } finally {
      setLoading(false);
    }
  };

  const availableCount = available.filter((p) => p.status === 'AVAILABLE').length;

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-4 border-b border-gray-100 dark:border-gray-700 pb-3">
        {TABS.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium ${tab === t.key
              ? 'bg-brand-blue-600 text-white'
              : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {error && <div className="bg-red-50 text-red-600 text-sm px-3 py-2 rounded-lg mb-4">{error}</div>}

      {tab === 'available' && (
        <>
          <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
            <p className="text-xs text-gray-500">
              {available.length} active member(s) &middot; {availableCount} available &middot; {available.length - availableCount} already assigned
            </p>
            <ExportButtons busy={busy} onExport={(f) => exportWith(downloadAvailableSuretyReport, f)} />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-700 text-gray-500 dark:text-gray-300 text-xs">
                <tr><Th>S.No</Th><Th>Member Name</Th><Th>Member ID</Th><Th>Mobile Number</Th><Th>Joining Date</Th><Th>Surety Availability</Th></tr>
              </thead>
              <tbody>
                {available.map((p) => (
                  <tr key={p.memberId} className="border-t border-gray-100 dark:border-gray-700">
                    <td className="px-3 py-2 text-gray-500">{p.serial}</td>
                    <td className="px-3 py-2 text-gray-800 dark:text-white">{p.name}</td>
                    <td className="px-3 py-2 text-gray-600 dark:text-gray-300">{p.memberCode}</td>
                    <td className="px-3 py-2 text-gray-600 dark:text-gray-300">{p.mobileNumber || '-'}</td>
                    <td className="px-3 py-2 text-gray-600 dark:text-gray-300">{p.joiningDate || '-'}</td>
                    <td className="px-3 py-2"><StatusBadge status={p.status} /></td>
                  </tr>
                ))}
                {!loading && available.length === 0 && (
                  <tr><td colSpan={6} className="px-3 py-6 text-center text-gray-400">No active members.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === 'search' && (
        <>
          <form onSubmit={runSearch} className="flex gap-2 mb-4 max-w-lg">
            <input className="input-field" placeholder="Search by name, mobile number or Member ID..."
              value={query} onChange={(e) => setQuery(e.target.value)} />
            <button type="submit" className="btn-primary flex items-center gap-1 text-sm px-4">
              <span className="material-icons text-lg">search</span> Search
            </button>
          </form>

          {results && results.length === 0 && <p className="text-sm text-gray-400">No matching person found.</p>}

          {results && results.length > 1 && (
            <div className="flex flex-wrap gap-2 mb-4">
              {results.map((r) => (
                <button key={r.memberId} onClick={() => setSelected(r)}
                  className={`px-3 py-1.5 rounded-lg text-sm border ${selected?.memberId === r.memberId
                    ? 'bg-brand-blue-600 text-white border-brand-blue-600'
                    : 'border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300'}`}>
                  {r.name} ({r.memberCode}) &middot; {r.mobileNumber || 'no mobile'}
                </button>
              ))}
            </div>
          )}

          {selected && (
            <div className="space-y-4">
              <div className="border border-gray-100 dark:border-gray-700 rounded-lg p-4">
                <h4 className="font-semibold text-gray-700 dark:text-white text-sm mb-3">Surety Person Details</h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                  <div><p className="text-gray-400 text-xs">Name</p><p className="font-medium text-gray-800 dark:text-white">{selected.name}</p></div>
                  <div><p className="text-gray-400 text-xs">Member ID</p><p className="font-medium text-gray-800 dark:text-white">{selected.memberCode}</p></div>
                  <div><p className="text-gray-400 text-xs">Mobile Number</p><p className="font-medium text-gray-800 dark:text-white">{selected.mobileNumber || '-'}</p></div>
                  <div><p className="text-gray-400 text-xs">Surety Availability</p><StatusBadge status={selected.status} /></div>
                </div>
              </div>

              {selected.status === 'ALREADY ASSIGNED' ? (
                <div className="border border-amber-200 bg-amber-50/60 dark:bg-amber-900/10 rounded-lg p-4">
                  <h4 className="font-semibold text-gray-700 dark:text-white text-sm mb-3">Borrower &amp; Loan Details</h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                    <div><p className="text-gray-400 text-xs">Borrower Name</p><p className="font-medium text-gray-800 dark:text-white">{selected.borrowerName}</p></div>
                    <div><p className="text-gray-400 text-xs">Borrower Member ID</p><p className="font-medium text-gray-800 dark:text-white">{selected.borrowerMemberCode}</p></div>
                    <div><p className="text-gray-400 text-xs">Borrower Mobile</p><p className="font-medium text-gray-800 dark:text-white">{selected.borrowerMobile || '-'}</p></div>
                    <div><p className="text-gray-400 text-xs">Loan Reference</p><p className="font-medium text-gray-800 dark:text-white">{selected.loanReference}</p></div>
                    <div><p className="text-gray-400 text-xs">Loan Amount</p><p className="font-medium text-gray-800 dark:text-white">{money(selected.loanAmount)}</p></div>
                    <div><p className="text-gray-400 text-xs">Loan Date</p><p className="font-medium text-gray-800 dark:text-white">{selected.loanDate}</p></div>
                    <div><p className="text-gray-400 text-xs">Loan Status</p><p className="font-medium text-gray-800 dark:text-white">{selected.loanStatus}</p></div>
                    <div><p className="text-gray-400 text-xs">Surety Assignment Date</p><p className="font-medium text-gray-800 dark:text-white">{selected.assignmentDate}</p></div>
                  </div>
                </div>
              ) : (
                <p className={`text-sm rounded-lg px-3 py-2 ${selected.status === 'AVAILABLE'
                  ? 'bg-brand-green-50 text-brand-green-700' : 'bg-gray-50 text-gray-600'}`}>
                  {selected.message}
                </p>
              )}
            </div>
          )}
        </>
      )}

      {tab === 'history' && (
        <>
          <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
            <p className="text-xs text-gray-500">{history.length} assignment(s) on record</p>
            <ExportButtons busy={busy} onExport={(f) => exportWith(downloadSuretyHistoryReport, f)} />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-700 text-gray-500 dark:text-gray-300 text-xs">
                <tr><Th>S.No</Th><Th>Surety Person</Th><Th>Borrower</Th><Th>Borrower Member ID</Th><Th>Loan Ref</Th><Th>Loan Amount</Th><Th>Assignment Date</Th><Th>Loan Status</Th></tr>
              </thead>
              <tbody>
                {history.map((a) => (
                  <tr key={a.loanId} className="border-t border-gray-100 dark:border-gray-700">
                    <td className="px-3 py-2 text-gray-500">{a.serial}</td>
                    <td className="px-3 py-2 text-gray-800 dark:text-white">{a.suretyName} <span className="text-xs text-gray-400">({a.suretyMemberCode})</span></td>
                    <td className="px-3 py-2 text-gray-600 dark:text-gray-300">{a.borrowerName}</td>
                    <td className="px-3 py-2 text-gray-600 dark:text-gray-300">{a.borrowerMemberCode}</td>
                    <td className="px-3 py-2 text-gray-600 dark:text-gray-300 font-mono text-xs">{a.loanReference}</td>
                    <td className="px-3 py-2 text-gray-600 dark:text-gray-300">{money(a.loanAmount)}</td>
                    <td className="px-3 py-2 text-gray-600 dark:text-gray-300">{a.assignmentDate || '-'}</td>
                    <td className="px-3 py-2"><span className={a.loanStatus === 'ACTIVE' ? 'badge-active' : 'badge-inactive'}>{a.loanStatus}</span></td>
                  </tr>
                ))}
                {!loading && history.length === 0 && (
                  <tr><td colSpan={8} className="px-3 py-6 text-center text-gray-400">No surety assignments yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
