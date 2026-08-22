import React, { useEffect, useState, useCallback } from 'react';
import { getLoans, createLoan } from '../api/loanApi';
import { getDueToday, getOverdueEmis } from '../api/emiApi';
import LoanFormModal from './LoanFormModal';
import LoanDetailModal from './LoanDetailModal';

export default function Loans() {
  const [loans, setLoans] = useState([]);
  const [dueToday, setDueToday] = useState([]);
  const [overdue, setOverdue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [showForm, setShowForm] = useState(false);
  const [selectedLoan, setSelectedLoan] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [loanData, dueTodayData, overdueData] = await Promise.all([
        getLoans(),
        getDueToday(),
        getOverdueEmis(),
      ]);
      setLoans(loanData);
      setDueToday(dueTodayData);
      setOverdue(overdueData);
    } catch {
      setError('Failed to load loan data. Check that the backend is running.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (selectedLoan) {
      const updated = loans.find((l) => l.id === selectedLoan.id);
      if (updated) setSelectedLoan(updated);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loans]);

  const handleCreate = async (payload) => {
    await createLoan(payload);
    setShowForm(false);
    load();
  };

  const filteredLoans = loans.filter((l) => (statusFilter === 'ALL' ? true : l.status === statusFilter));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white">Loan Management</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">{loans.length} loans on record</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary flex items-center gap-2">
          <span className="material-icons text-lg">add_circle</span> Disburse Loan
        </button>
      </div>

      {error && <div className="card text-red-600 text-sm">{error}</div>}

      {(dueToday.length > 0 || overdue.length > 0) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {dueToday.length > 0 && (
            <div className="card bg-amber-50 dark:bg-amber-900/10 border-amber-100 dark:border-amber-900/30">
              <p className="text-sm font-semibold text-amber-700 flex items-center gap-2 mb-2">
                <span className="material-icons text-base">event</span> EMI Due Today ({dueToday.length})
              </p>
              <ul className="text-xs text-amber-700 space-y-1">
                {dueToday.slice(0, 5).map((e) => (
                  <li key={e.id}>{e.memberName} — ₹{e.amount} (Installment #{e.installmentNumber})</li>
                ))}
              </ul>
            </div>
          )}
          {overdue.length > 0 && (
            <div className="card bg-red-50 dark:bg-red-900/10 border-red-100 dark:border-red-900/30">
              <p className="text-sm font-semibold text-red-700 flex items-center gap-2 mb-2">
                <span className="material-icons text-base">warning</span> Overdue EMIs ({overdue.length})
              </p>
              <ul className="text-xs text-red-700 space-y-1">
                {overdue.slice(0, 5).map((e) => (
                  <li key={e.id}>{e.memberName} — ₹{e.amount} due {e.dueDate}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <div className="card">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-semibold text-gray-700 dark:text-white">All Loans</h3>
          <select className="input-field w-40" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="ALL">All Status</option>
            <option value="ACTIVE">Active</option>
            <option value="CLOSED">Closed</option>
          </select>
        </div>

        {loading ? (
          <p className="text-sm text-gray-400 py-8 text-center">Loading loans...</p>
        ) : filteredLoans.length === 0 ? (
          <p className="text-sm text-gray-400 py-8 text-center">No loans found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 dark:text-gray-400 text-xs uppercase border-b border-gray-100 dark:border-gray-700">
                  <th className="py-3 px-2">Member</th>
                  <th className="py-3 px-2">Loan Amount</th>
                  <th className="py-3 px-2">EMI</th>
                  <th className="py-3 px-2">Progress</th>
                  <th className="py-3 px-2">Remaining</th>
                  <th className="py-3 px-2">Status</th>
                  <th className="py-3 px-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredLoans.map((l) => (
                  <tr key={l.id} className="border-b border-gray-50 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/40">
                    <td className="py-3 px-2">
                      <p className="font-medium text-gray-800 dark:text-white">{l.memberName}</p>
                      <p className="text-xs text-gray-400">{l.memberCode}</p>
                    </td>
                    <td className="py-3 px-2 text-gray-600 dark:text-gray-300">₹{l.loanAmount.toLocaleString('en-IN')}</td>
                    <td className="py-3 px-2 text-gray-600 dark:text-gray-300">₹{l.emiAmount.toLocaleString('en-IN')}</td>
                    <td className="py-3 px-2 text-gray-600 dark:text-gray-300">{l.installmentsPaid}/{l.numberOfInstallments}</td>
                    <td className="py-3 px-2 text-amber-600 font-medium">₹{l.remainingBalance.toLocaleString('en-IN')}</td>
                    <td className="py-3 px-2">
                      <span className={l.status === 'ACTIVE' ? 'badge-active' : 'badge-inactive'}>{l.status}</span>
                      {l.hasOverdueEmi && <span className="ml-1 bg-red-100 text-red-700 text-[10px] font-semibold px-1.5 py-0.5 rounded-full">Overdue</span>}
                    </td>
                    <td className="py-3 px-2 text-right">
                      <button onClick={() => setSelectedLoan(l)} className="btn-secondary text-xs px-3 py-1.5">
                        View / Pay EMI
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showForm && <LoanFormModal onClose={() => setShowForm(false)} onSave={handleCreate} />}

      {selectedLoan && (
        <LoanDetailModal
          loan={selectedLoan}
          onClose={() => setSelectedLoan(null)}
          onLoanUpdated={load}
        />
      )}
    </div>
  );
}
