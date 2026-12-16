import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { getSpecialLoans, createSpecialLoan } from '../api/specialLoanApi';
import SpecialLoanFormModal from './SpecialLoanFormModal';
import SpecialLoanDetailModal from './SpecialLoanDetailModal';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export default function SpecialLoans() {
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [showForm, setShowForm] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setLoans(await getSpecialLoans());
    } catch {
      setError('Failed to load special loans. Check that the backend is running.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const activeMemberIds = useMemo(
    () => new Set(loans.filter((l) => l.status === 'ACTIVE').map((l) => l.memberId)),
    [loans],
  );

  const handleCreate = async (payload) => {
    await createSpecialLoan(payload);
    setShowForm(false);
    load();
  };

  const filtered = loans.filter((l) => (statusFilter === 'ALL' ? true : l.status === statusFilter));
  const selected = loans.find((l) => l.id === selectedId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white">Special Loan</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">{loans.length} special loans on record</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary flex items-center gap-2">
          <span className="material-icons text-lg">add_circle</span> Disburse Special Loan
        </button>
      </div>

      {error && <div className="card text-red-600 text-sm">{error}</div>}

      <div className="card">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-semibold text-gray-700 dark:text-white">All Special Loans</h3>
          <select className="input-field w-40" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="ALL">All Status</option>
            <option value="ACTIVE">Active</option>
            <option value="CLOSED">Closed</option>
          </select>
        </div>

        {loading ? (
          <p className="text-sm text-gray-400 py-8 text-center">Loading special loans...</p>
        ) : filtered.length === 0 ? (
          <p className="text-sm text-gray-400 py-8 text-center">No special loans found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 dark:text-gray-400 text-xs uppercase border-b border-gray-100 dark:border-gray-700">
                  <th className="py-3 px-2">Member Name</th>
                  <th className="py-3 px-2">Member ID</th>
                  <th className="py-3 px-2">Loan Amount</th>
                  <th className="py-3 px-2">Interest Rate</th>
                  <th className="py-3 px-2">Total Payable</th>
                  <th className="py-3 px-2">EMI Amount</th>
                  <th className="py-3 px-2">Installments</th>
                  <th className="py-3 px-2">Paid Installments</th>
                  <th className="py-3 px-2">Remaining Balance</th>
                  <th className="py-3 px-2">Loan Date</th>
                  <th className="py-3 px-2">Loan Status</th>
                  <th className="py-3 px-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((l) => (
                  <tr key={l.id} className="border-b border-gray-50 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/40">
                    <td className="py-3 px-2">
                      <p className="font-medium text-gray-800 dark:text-white">{l.memberName}</p>
                      <p className="text-xs text-gray-400">{l.loanCode}</p>
                    </td>
                    <td className="py-3 px-2 text-gray-600 dark:text-gray-300">{l.memberCode}</td>
                    <td className="py-3 px-2 text-gray-600 dark:text-gray-300">{inr(l.loanAmount)}</td>
                    <td className="py-3 px-2 text-gray-600 dark:text-gray-300">{l.interestRate} per ₹100 / month</td>
                    <td className="py-3 px-2 text-gray-600 dark:text-gray-300">{inr(l.totalPayable)}</td>
                    <td className="py-3 px-2 text-gray-600 dark:text-gray-300">{inr(l.emiAmount)}</td>
                    <td className="py-3 px-2 text-gray-600 dark:text-gray-300">{l.numberOfInstallments}</td>
                    <td className="py-3 px-2 text-gray-600 dark:text-gray-300">{l.installmentsPaid}</td>
                    <td className="py-3 px-2 text-amber-600 font-medium">{inr(l.remainingBalance)}</td>
                    <td className="py-3 px-2 text-gray-600 dark:text-gray-300">{l.loanDate}</td>
                    <td className="py-3 px-2">
                      <span className={l.status === 'ACTIVE' ? 'badge-active' : 'badge-inactive'}>{l.status}</span>
                      {l.hasOverdueEmi && <span className="ml-1 bg-red-100 text-red-700 text-[10px] font-semibold px-1.5 py-0.5 rounded-full">Overdue</span>}
                    </td>
                    <td className="py-3 px-2 text-right">
                      <button onClick={() => setSelectedId(l.id)} className="btn-secondary text-xs px-3 py-1.5">View Details</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showForm && (
        <SpecialLoanFormModal onClose={() => setShowForm(false)} onSave={handleCreate} activeMemberIds={activeMemberIds} />
      )}

      {selected && (
        <SpecialLoanDetailModal loan={selected} onClose={() => setSelectedId(null)} onChanged={load} />
      )}
    </div>
  );
}
