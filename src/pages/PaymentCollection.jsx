import React, { useState } from 'react';
import MemberSearchBar from '../components/common/MemberSearchBar';
import PaymentSuccessDialog from '../components/common/PaymentSuccessDialog';
import { collect, getCollectionDues } from '../api/collectionApi';

function currentMonthStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export default function PaymentCollection() {
  const [member, setMember] = useState(null);
  const [summary, setSummary] = useState(null); // latest dues for the member (from /collections/dues)
  const [nextEmi, setNextEmi] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successResult, setSuccessResult] = useState(null);
  const [saving, setSaving] = useState(false);

  const [collectContribution, setCollectContribution] = useState(false);
  const [contributionAmount, setContributionAmount] = useState(0);
  const [collectEmi, setCollectEmi] = useState(false);
  const [emiAmount, setEmiAmount] = useState(0);
  const [penaltyAmount, setPenaltyAmount] = useState('');
  const [penaltyReason, setPenaltyReason] = useState('');
  const [otherCharges, setOtherCharges] = useState('');
  const [otherChargesDescription, setOtherChargesDescription] = useState('');
  const [remarks, setRemarks] = useState('');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().slice(0, 10));
  const [paymentMode, setPaymentMode] = useState('CASH');
  const [transactionReference, setTransactionReference] = useState('');

  const resetForm = () => {
    setCollectContribution(false);
    setContributionAmount(0);
    setCollectEmi(false);
    setEmiAmount(0);
    setPenaltyAmount('');
    setPenaltyReason('');
    setOtherCharges('');
    setOtherChargesDescription('');
    setRemarks('');
    setTransactionReference('');
  };

  const handleSelectMember = async (m) => {
    setMember(m);
    setSuccessResult(null);
    setError('');
    resetForm();
    await refreshMemberData(m);
  };

  /** Reloads summary/loan/EMI data for a member WITHOUT touching successResult or the form -
   *  used after a successful collection so the "Payment Collected" dialog stays visible
   *  while the underlying dues info silently refreshes behind it. */
  const refreshMemberData = async (m) => {
    setLoading(true);
    try {
      // One call: member, contribution, loan/EMI, penalty and other-charge dues straight from the database
      const data = await getCollectionDues(m.id);
      setSummary(data);

      // Pre-select the components that are actually due so they can be collected together
      setContributionAmount(data.contributionPaidStatus ? data.monthlyAmount : data.contributionDue);
      setCollectContribution(!data.contributionPaidStatus && data.contributionDue > 0);

      if (data.nextEmiId) {
        setNextEmi({
          id: data.nextEmiId,
          installmentNumber: data.nextEmiNumber,
          dueDate: data.nextEmiDueDate,
          amount: data.emiAmount,
        });
        setEmiAmount(data.emiAmount);
        setCollectEmi(!!data.emiDueThisPeriod);
      } else {
        setNextEmi(null);
        setEmiAmount(0);
        setCollectEmi(false);
      }
      setOtherCharges(data.otherChargesDue > 0 ? data.otherChargesDue : '');
    } catch {
      setError('Failed to load member details.');
    } finally {
      setLoading(false);
    }
  };

  const contributionToCollect = collectContribution ? Number(contributionAmount) || 0 : 0;
  const emiToCollect = collectEmi && nextEmi ? Number(emiAmount) || 0 : 0;
  const penaltyToCollect = Number(penaltyAmount) || 0;
  const otherChargesToCollect = Number(otherCharges) || 0;
  const totalAmountCollected = contributionToCollect + emiToCollect + penaltyToCollect + otherChargesToCollect;
  const inr = (n) => `₹${(Number(n) || 0).toLocaleString('en-IN')}`;
  // Balance still due after the components ticked below are collected
  const remainingAfterPayment = summary ? Math.max(0, summary.totalAmountDue - totalAmountCollected) : 0;
  const excessCollected = summary ? Math.max(0, totalAmountCollected - summary.totalAmountDue) : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!collectContribution && !collectEmi && penaltyToCollect <= 0 && otherChargesToCollect <= 0) {
      setError('Enter at least one of: monthly contribution, EMI, penalty, or other charges.');
      return;
    }
    setSaving(true);
    try {
      const res = await collect({
        memberId: member.id,
        paymentDate,
        paymentMode,
        collectContribution,
        contributionMonth: currentMonthStr(),
        contributionAmount: collectContribution ? contributionToCollect : null,
        emiId: collectEmi && nextEmi ? nextEmi.id : null,
        emiAmount: collectEmi ? emiToCollect : null,
        penaltyAmount: penaltyToCollect > 0 ? penaltyToCollect : null,
        penaltyReason,
        otherCharges: otherChargesToCollect > 0 ? otherChargesToCollect : null,
        otherChargesDescription,
        remarks,
        transactionReference: paymentMode !== 'CASH' ? transactionReference : null,
      });
      setSuccessResult(res);
      resetForm();
      refreshMemberData(member);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to record payment collection');
    } finally {
      setSaving(false);
    }
  };

  const handleNewPayment = () => {
    setSuccessResult(null);
    setMember(null);
    setSummary(null);
    setNextEmi(null);
    setError('');
    resetForm();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white">Payment Collection</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">Search a member to collect contribution, EMI, penalty, and other charges together</p>
      </div>

      <div className="card">
        <MemberSearchBar onSelect={handleSelectMember} />
      </div>

      {error && <div className="card text-red-600 text-sm">{error}</div>}

      {loading && <p className="text-sm text-gray-400">Loading member details...</p>}

      {summary && !loading && (
        <>
          {/* Auto-displayed member & dues info */}
          <div className="card">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-14 h-14 rounded-full bg-brand-blue-100 text-brand-blue-700 flex items-center justify-center text-xl font-bold flex-shrink-0">
                {summary.memberName?.[0]?.toUpperCase() || '?'}
              </div>
              <div>
                <p className="font-bold text-gray-800 dark:text-white">{summary.memberName}</p>
                <p className="text-xs text-gray-400">{summary.memberCode} &middot; {summary.mobileNumber || 'No mobile on file'}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
              <div>
                <p className="text-gray-400 text-xs">Monthly Contribution</p>
                <p className="font-medium text-gray-800 dark:text-white">{inr(summary.monthlyAmount)}</p>
              </div>
              <div>
                <p className="text-gray-400 text-xs">Contribution Due ({summary.billingMonth})</p>
                <p className="font-medium text-gray-800 dark:text-white">{inr(summary.contributionDue)}</p>
              </div>
              <div>
                <p className="text-gray-400 text-xs">Contribution Paid</p>
                <p className="font-medium text-gray-800 dark:text-white">{inr(summary.contributionPaid)}</p>
              </div>
              <div>
                <p className="text-gray-400 text-xs">This Month's Status</p>
                <span className={summary.contributionPaidStatus ? 'badge-paid' : 'badge-pending'}>
                  {summary.contributionPaidStatus ? 'Paid' : 'Pending'}
                </span>
              </div>
              <div>
                <p className="text-gray-400 text-xs">Previous Outstanding Amount</p>
                <p className="font-medium text-red-600">{inr(summary.previousOutstanding)}</p>
              </div>
              <div>
                <p className="text-gray-400 text-xs">Total Penalty Collected</p>
                <p className="font-medium text-gray-800 dark:text-white">{inr(summary.totalPenaltyCollected)}</p>
              </div>

              {summary.hasActiveLoan ? (
                <>
                  <div>
                    <p className="text-gray-400 text-xs">Active Loan Amount</p>
                    <p className="font-medium text-gray-800 dark:text-white">{inr(summary.loanAmount)}</p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-xs">EMI Amount</p>
                    <p className="font-medium text-gray-800 dark:text-white">
                      {summary.nextEmiId ? `${inr(summary.emiAmount)} (due ${summary.nextEmiDueDate})` : 'No EMI due'}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-xs">Interest in EMI (per month)</p>
                    <p className="font-medium text-gray-800 dark:text-white">{inr(summary.monthlyInterestAmount)}</p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-xs">Total Installments</p>
                    <p className="font-medium text-gray-800 dark:text-white">{summary.totalInstallments}</p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-xs">Paid / Remaining Installments</p>
                    <p className="font-medium text-gray-800 dark:text-white">{summary.paidInstallments} / {summary.remainingInstallments}</p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-xs">Remaining Loan Balance</p>
                    <p className="font-medium text-amber-600">{inr(summary.remainingLoanBalance)}</p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-xs">Loan Payment Status</p>
                    <span className={summary.loanPaymentStatus === 'OVERDUE' ? 'badge-overdue' : summary.loanPaymentStatus === 'PENDING' ? 'badge-pending' : 'badge-paid'}>
                      {{ OVERDUE: 'Overdue', PENDING: 'Due this month', UP_TO_DATE: 'Up to date', COMPLETED: 'Completed' }[summary.loanPaymentStatus] || summary.loanPaymentStatus}
                    </span>
                  </div>
                </>
              ) : (
                <div className="col-span-2 sm:col-span-3">
                  <p className="text-gray-400 text-xs">Active Loan</p>
                  <p className="font-medium text-gray-500">None</p>
                </div>
              )}
            </div>

            {/* Payment breakdown - same figures the server uses for Total Amount Due */}
            <div className="mt-4 bg-gray-50 dark:bg-gray-700/40 rounded-lg p-4 space-y-1 text-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-1">Payment Breakdown ({summary.billingMonth})</p>
              <div className="flex justify-between"><span className="text-gray-500">Monthly Contribution</span><span>{inr(summary.contributionDue)}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">EMI (principal)</span><span>{inr(summary.emiPrincipalDue)}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Interest</span><span>{inr(summary.interestDue)}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Previous Outstanding</span><span>{inr(summary.previousOutstanding)}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Penalty</span><span>{inr(summary.penaltyDue)}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Other Charges</span><span>{inr(summary.otherChargesDue)}</span></div>
              <div className="flex justify-between font-semibold text-red-600 pt-1 border-t border-gray-200 dark:border-gray-600">
                <span>Total Amount Due</span><span>{inr(summary.totalAmountDue)}</span>
              </div>
              {summary.hasActiveLoan && !summary.emiDueThisPeriod && summary.nextEmiId && (
                <p className="text-[11px] text-gray-400">Next EMI is due on {summary.nextEmiDueDate}, so it is not part of this period's due (it can still be paid in advance below).</p>
              )}
            </div>
          </div>

          {/* Editable collection form */}
          <form onSubmit={handleSubmit} className="card space-y-5">
            <h3 className="font-semibold text-gray-700 dark:text-white">Collect Payment</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className={summary.contributionPaidStatus ? 'opacity-50' : ''}>
                <label className="flex items-center gap-2 mb-1">
                  <input type="checkbox" disabled={summary.contributionPaidStatus} checked={collectContribution}
                    onChange={(e) => setCollectContribution(e.target.checked)} />
                  <span className="label-text mb-0">Monthly Contribution (₹) {summary.contributionPaidStatus && '- already paid'}</span>
                </label>
                <input type="number" className="input-field" value={contributionAmount}
                  disabled={!collectContribution} onChange={(e) => setContributionAmount(e.target.value)} min={0} step="0.01" />
              </div>

              <div className={!nextEmi ? 'opacity-50' : ''}>
                <label className="flex items-center gap-2 mb-1">
                  <input type="checkbox" disabled={!nextEmi} checked={collectEmi}
                    onChange={(e) => setCollectEmi(e.target.checked)} />
                  <span className="label-text mb-0">
                    EMI Amount (₹) {nextEmi ? `- Installment #${nextEmi.installmentNumber}` : '- no EMI due'}
                  </span>
                </label>
                <input type="number" className="input-field" value={emiAmount}
                  disabled={!collectEmi} onChange={(e) => setEmiAmount(e.target.value)} min={0} step="0.01" />
              </div>

              <div>
                <label className="label-text">Penalty Amount (₹)</label>
                <input type="number" className="input-field" value={penaltyAmount}
                  onChange={(e) => setPenaltyAmount(e.target.value)} min={0} step="0.01" placeholder="0.00" />
              </div>
              <div>
                <label className="label-text">Penalty Reason</label>
                <input className="input-field" value={penaltyReason} onChange={(e) => setPenaltyReason(e.target.value)}
                  placeholder="e.g. Late payment" />
              </div>

              <div>
                <label className="label-text">Other Charges (₹) - Optional</label>
                <input type="number" className="input-field" value={otherCharges}
                  onChange={(e) => setOtherCharges(e.target.value)} min={0} step="0.01" placeholder="0.00" />
              </div>
              <div>
                <label className="label-text">Other Charges Description</label>
                <input className="input-field" value={otherChargesDescription} onChange={(e) => setOtherChargesDescription(e.target.value)}
                  placeholder="e.g. Book/ID card fee" />
              </div>
            </div>

            <div>
              <label className="label-text">Remarks</label>
              <textarea className="input-field" rows={2} value={remarks} onChange={(e) => setRemarks(e.target.value)} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label-text">Payment Date</label>
                <input type="date" className="input-field" value={paymentDate} onChange={(e) => setPaymentDate(e.target.value)} required />
              </div>
              <div>
                <label className="label-text">Payment Mode</label>
                <select className="input-field" value={paymentMode} onChange={(e) => setPaymentMode(e.target.value)}>
                  <option value="CASH">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="BANK">Bank Transfer</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
              {paymentMode !== 'CASH' && (
                <div className="sm:col-span-2">
                  <label className="label-text">Transaction / Reference Number</label>
                  <input className="input-field" value={transactionReference} onChange={(e) => setTransactionReference(e.target.value)}
                    placeholder={paymentMode === 'UPI' ? 'e.g. UPI transaction ID' : 'e.g. Bank UTR / reference number'} />
                </div>
              )}
            </div>

            <div className="bg-brand-blue-50 dark:bg-brand-blue-900/10 border border-brand-blue-100 dark:border-brand-blue-900/30 rounded-lg p-4 space-y-1 text-sm">
              <div className="flex justify-between"><span className="text-gray-500">Monthly Contribution</span><span>₹{contributionToCollect.toLocaleString('en-IN')}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">EMI Amount</span><span>₹{emiToCollect.toLocaleString('en-IN')}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Penalty Amount</span><span>₹{penaltyToCollect.toLocaleString('en-IN')}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Other Charges</span><span>₹{otherChargesToCollect.toLocaleString('en-IN')}</span></div>
              <div className="flex justify-between font-semibold text-brand-blue-700 pt-1 border-t border-brand-blue-100 dark:border-brand-blue-900/30">
                <span>Total Amount Collected</span><span>₹{totalAmountCollected.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-gray-500">
                <span>Total Amount Due</span><span>{inr(summary.totalAmountDue)}</span>
              </div>
              <div className={`flex justify-between font-medium ${remainingAfterPayment > 0 ? 'text-amber-600' : 'text-green-600'}`}>
                <span>Remaining Due After This Payment</span><span>{inr(remainingAfterPayment)}</span>
              </div>
              {excessCollected > 0 && (
                <p className="text-[11px] text-gray-400">Collecting {inr(excessCollected)} more than the current due (e.g. an advance EMI or extra charges).</p>
              )}
            </div>

            <button type="submit" disabled={saving || totalAmountCollected <= 0} className="btn-primary w-full">
              {saving ? 'Processing...' : `Collect ₹${totalAmountCollected.toLocaleString('en-IN')}`}
            </button>
          </form>
        </>
      )}

      {successResult && (
        <PaymentSuccessDialog
          result={successResult}
          onNewPayment={handleNewPayment}
          onClose={() => setSuccessResult(null)}
        />
      )}
    </div>
  );
}
