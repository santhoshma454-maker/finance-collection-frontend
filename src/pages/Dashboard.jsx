import React, { useEffect, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, LineChart, Line, ComposedChart, Area,
} from 'recharts';
import {
  getDashboardStats, getLoanDistribution, getEmiTrend, getCashFlow,
  getLoanRecoveryTrend, getPenaltyTrend, getContributionTrend, getOutstandingByMember,
} from '../api/dashboardApi';
import StatCard from '../components/common/StatCard';

const PIE_COLORS = ['#059669', '#f59e0b'];
const LOAN_COLORS = { ACTIVE: '#2563eb', CLOSED: '#9ca3af' };

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [contributionTrend, setContributionTrend] = useState([]);
  const [pieData, setPieData] = useState([]);
  const [loanDistribution, setLoanDistribution] = useState([]);
  const [emiTrend, setEmiTrend] = useState([]);
  const [cashFlow, setCashFlow] = useState([]);
  const [loanRecoveryTrend, setLoanRecoveryTrend] = useState([]);
  const [penaltyTrend, setPenaltyTrend] = useState([]);
  const [outstandingByMember, setOutstandingByMember] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [
        statsData, loanDist, emiTrendData, cashFlowData,
        recoveryData, penaltyData, contributionData, outstandingData,
      ] = await Promise.all([
        getDashboardStats(),
        getLoanDistribution(),
        getEmiTrend(6),
        getCashFlow(6),
        getLoanRecoveryTrend(6),
        getPenaltyTrend(6),
        getContributionTrend(6),
        getOutstandingByMember(10),
      ]);
      setStats(statsData);
      setLoanDistribution(loanDist);
      setEmiTrend(emiTrendData);
      setCashFlow(cashFlowData);
      setLoanRecoveryTrend(recoveryData);
      setPenaltyTrend(penaltyData);
      setContributionTrend(contributionData);
      setOutstandingByMember(outstandingData);

      setPieData([
        { name: 'Paid', value: statsData.membersPaidThisMonth || 0 },
        { name: 'Pending', value: statsData.membersPendingPayment || 0 },
      ]);
    } catch (err) {
      setError('Could not load dashboard data. Make sure the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 60000); // refresh every 60s
    return () => clearInterval(interval);
  }, []);

  if (loading && !stats) {
    return <div className="text-gray-400 text-sm p-6">Loading dashboard...</div>;
  }

  if (error) {
    return (
      <div className="card text-red-600 text-sm">{error}</div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white">Dashboard</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">Overview of your collection business</p>
        </div>
        <button onClick={loadData} className="btn-secondary flex items-center gap-2 text-sm">
          <span className="material-icons text-base">refresh</span> Refresh
        </button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        <StatCard icon="groups" label="Total Members" value={stats.totalMembers} color="blue" />
        <StatCard icon="how_to_reg" label="Active Members" value={stats.activeMembers} color="green" />
        <StatCard icon="task_alt" label="Paid This Month" value={stats.membersPaidThisMonth} color="green" />
        <StatCard icon="pending_actions" label="Pending Payment" value={stats.membersPendingPayment} color="amber" />
        <StatCard icon="payments" label="Contributions Collected This Month" value={stats.totalCollectionThisMonth.toLocaleString('en-IN')} color="blue" suffix="₹" />
        <StatCard icon="savings" label="Total Monthly Contributions Collected" value={stats.totalContributionsCollected.toLocaleString('en-IN')} color="green" suffix="₹" />
        <StatCard icon="hourglass_empty" label="Total Contributions Pending" value={stats.totalContributionsPending.toLocaleString('en-IN')} color="amber" suffix="₹" />
        <StatCard icon="paid" label="Total Loan EMI Collected" value={stats.totalLoanEmiCollected.toLocaleString('en-IN')} color="purple" suffix="₹" />
        <StatCard icon="account_balance" label="Total Loan Outstanding" value={stats.totalLoanOutstanding.toLocaleString('en-IN')} color="purple" suffix="₹" />
        <StatCard icon="request_quote" label="EMI Received This Month" value={stats.totalEmiReceivedThisMonth.toLocaleString('en-IN')} color="purple" suffix="₹" />
        <StatCard icon="trending_up" label="Interest Earned This Month" value={stats.interestEarnedThisMonth.toLocaleString('en-IN')} color="green" suffix="₹" />
        <StatCard icon="account_balance" label="Active Loans" value={stats.activeLoans} color="blue" />
        <StatCard icon="gavel" label="Total Penalty Collected" value={stats.totalPenaltyCollectedThisMonth.toLocaleString('en-IN')} color="red" suffix="₹" />
        <StatCard icon="event_busy" label="Members with Pending EMI" value={stats.membersWithPendingEmi} color="amber" />
        <StatCard icon="hourglass_empty" label="Pending Monthly Contributions" value={stats.membersWithPendingContribution} color="amber" />
        {/* Special Loans - tracked separately from regular loans */}
        <StatCard icon="star" label="Total Special Loans Disbursed" value={(stats.totalSpecialLoansDisbursed ?? 0)} color="purple" />
        <StatCard icon="request_quote" label="Total Special Loan Amount" value={(stats.totalSpecialLoanAmount ?? 0).toLocaleString('en-IN')} color="purple" suffix="₹" />
        <StatCard icon="paid" label="Special Loan Amount Collected" value={(stats.specialLoanAmountCollected ?? 0).toLocaleString('en-IN')} color="green" suffix="₹" />
        <StatCard icon="account_balance" label="Special Loan Outstanding" value={(stats.specialLoanOutstanding ?? 0).toLocaleString('en-IN')} color="amber" suffix="₹" />
        <StatCard icon="task_alt" label="Active Special Loans" value={(stats.activeSpecialLoans ?? 0)} color="blue" />
        <StatCard icon="event_busy" label="Pending Special Loan Installments" value={(stats.pendingSpecialLoanInstallments ?? 0)} color="red" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card lg:col-span-2">
          <h3 className="font-semibold text-gray-700 dark:text-white mb-4">Contribution Collection Trend</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={contributionTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip formatter={(v) => `₹${Number(v).toLocaleString('en-IN')}`} />
              <Bar dataKey="collected" fill="#2563eb" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h3 className="font-semibold text-gray-700 dark:text-white mb-4">Paid vs Pending (This Month)</h3>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={85} label>
                {pieData.map((entry, index) => (
                  <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Legend />
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h3 className="font-semibold text-gray-700 dark:text-white mb-4">Loan Distribution</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={loanDistribution}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="status" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip formatter={(v) => `₹${Number(v).toLocaleString('en-IN')}`} />
              <Bar dataKey="totalAmount" radius={[6, 6, 0, 0]}>
                {loanDistribution.map((entry) => (
                  <Cell key={entry.status} fill={LOAN_COLORS[entry.status] || '#2563eb'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h3 className="font-semibold text-gray-700 dark:text-white mb-4">EMI Collection Trend</h3>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={emiTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip formatter={(v) => `₹${Number(v).toLocaleString('en-IN')}`} />
              <Line type="monotone" dataKey="emiCollected" stroke="#059669" strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h3 className="font-semibold text-gray-700 dark:text-white mb-4">Loan Recovery Trend</h3>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={loanRecoveryTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip formatter={(v) => `₹${Number(v).toLocaleString('en-IN')}`} />
              <Line type="monotone" dataKey="principalRecovered" stroke="#2563eb" strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h3 className="font-semibold text-gray-700 dark:text-white mb-4">Monthly Penalty Collection</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={penaltyTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip formatter={(v) => `₹${Number(v).toLocaleString('en-IN')}`} />
              <Bar dataKey="penaltyCollected" fill="#ef4444" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card lg:col-span-2">
          <h3 className="font-semibold text-gray-700 dark:text-white mb-4">Monthly Collections (Contributions vs Loan EMI)</h3>
          <ResponsiveContainer width="100%" height={260}>
            <ComposedChart data={cashFlow}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip formatter={(v) => `₹${Number(v).toLocaleString('en-IN')}`} />
              <Legend />
              <Area type="monotone" dataKey="contributions" name="Contributions Collected" fill="#d1fae5" stroke="#059669" />
              <Area type="monotone" dataKey="emiCollected" name="Loan EMI Collected" fill="#ede9fe" stroke="#7c3aed" />
              <Area type="monotone" dataKey="loansDisbursed" name="Loans Disbursed" fill="#fee2e2" stroke="#ef4444" />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        <div className="card lg:col-span-3">
          <h3 className="font-semibold text-gray-700 dark:text-white mb-4">Outstanding Amount by Member (Top 10)</h3>
          {outstandingByMember.length === 0 ? (
            <p className="text-sm text-gray-400 py-8 text-center">No outstanding amounts right now.</p>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={outstandingByMember} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis type="number" tick={{ fontSize: 12 }} />
                <YAxis type="category" dataKey="memberName" tick={{ fontSize: 12 }} width={120} />
                <Tooltip formatter={(v) => `₹${Number(v).toLocaleString('en-IN')}`} />
                <Bar dataKey="outstanding" fill="#f59e0b" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}
