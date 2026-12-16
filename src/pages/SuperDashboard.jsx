import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import StatCard from '../components/common/StatCard';
import { getGlobalStats } from '../api/organizationApi';
import { useAuth } from '../context/AuthContext';

const inr = (n) => Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });

export default function SuperDashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  const { selectOrganization } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    getGlobalStats().then(setStats).catch(() => setError('Failed to load statistics.'));
  }, []);

  const open = async (id) => {
    await selectOrganization(id);
    navigate('/dashboard');
  };

  if (!stats) return <p className="text-gray-400">{error || 'Loading...'}</p>;

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-gray-800 dark:text-white">Super Admin Dashboard</h1>
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <StatCard icon="domain" label="Total Organizations" value={stats.totalOrganizations} color="blue" />
        <StatCard icon="verified" label="Active Organizations" value={stats.activeOrganizations} color="green" />
        <StatCard icon="groups" label="Total Members" value={stats.totalMembers} color="purple" />
        <StatCard icon="payments" label="Total Payments" value={inr(stats.totalPayments)} suffix="₹" color="green" />
        <StatCard icon="account_balance" label="Total Loans" value={stats.totalLoans} color="blue" />
        <StatCard icon="pending_actions" label="Outstanding Loans" value={inr(stats.totalOutstandingLoans)} suffix="₹" color="red" />
      </div>

      <div className="card overflow-x-auto p-0">
        <div className="px-4 py-3 font-semibold text-gray-800 dark:text-white">Organizations</div>
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-gray-500 bg-gray-50 dark:bg-gray-700/50">
            <tr><th className="px-4 py-2">Name</th><th className="px-4 py-2">Status</th><th className="px-4 py-2">Members</th>
              <th className="px-4 py-2">Loans</th><th className="px-4 py-2">Outstanding (₹)</th><th className="px-4 py-2" /></tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-700 text-gray-700 dark:text-gray-200">
            {stats.perOrganization.map((o) => (
              <tr key={o.id}>
                <td className="px-4 py-2 font-medium">{o.name}</td>
                <td className="px-4 py-2">{o.status}</td>
                <td className="px-4 py-2">{o.members}</td>
                <td className="px-4 py-2">{o.loans}</td>
                <td className="px-4 py-2">{inr(o.outstanding)}</td>
                <td className="px-4 py-2 text-right">
                  {o.status === 'ACTIVE' && (
                    <button className="text-brand-blue-600 hover:underline" onClick={() => open(o.id)}>View dashboard</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
