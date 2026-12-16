import React, { useState } from 'react';
import ReceiptViewModal, { printReceiptNow } from '../../components/common/ReceiptViewModal';
import { getReceiptView } from '../../api/receiptApi';
import { downloadReceiptSmart } from '../../utils/receiptActions';

/**
 * Monthly contribution and loan EMI are separate transactions, so a collection that includes both
 * produces two receipts - each listed here with its own View / Print / Download actions.
 */
export default function PaymentSuccessDialog({ result, onNewPayment, onClose }) {
  const [receiptData, setReceiptData] = useState(null);
  const [busy, setBusy] = useState(''); // `${receiptNumber}:${action}`
  const [showPreview, setShowPreview] = useState(false);
  const [error, setError] = useState('');

  const receipts = result.receipts && result.receipts.length > 0
    ? result.receipts
    : [{ kind: '', label: 'Receipt', receiptNumber: result.receiptNumber, amount: result.totalAmount }];

  const run = async (receiptNumber, action) => {
    setError('');
    setBusy(`${receiptNumber}:${action}`);
    try {
      if (action === 'download') {
        await downloadReceiptSmart(receiptNumber);
      } else {
        const view = await getReceiptView(receiptNumber);
        setReceiptData(view);
        setShowPreview(true);
        if (action === 'print') setTimeout(() => printReceiptNow(), 150);
      }
    } catch {
      setError(action === 'download' ? 'Could not download the receipt PDF.' : 'Could not load the receipt.');
    } finally {
      setBusy('');
    }
  };

  return (
    <>
      <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4">
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-sm p-6 text-center">
          <div className="w-16 h-16 rounded-full bg-brand-green-100 dark:bg-brand-green-900/20 flex items-center justify-center mx-auto mb-4">
            <span className="material-icons text-brand-green-600 text-4xl">check_circle</span>
          </div>
          <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-1">Payment Collected Successfully</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">{result.memberName} &middot; {result.memberCode}</p>
          <p className="text-2xl font-bold text-brand-green-600 mb-4">₹{Number(result.totalAmount).toLocaleString('en-IN')}</p>

          {error && <div className="bg-red-50 text-red-600 text-xs px-3 py-2 rounded-lg mb-3">{error}</div>}

          <div className="space-y-2 mb-4 text-left">
            {receipts.map((r) => (
              <div key={r.receiptNumber} className="border border-gray-100 dark:border-gray-700 rounded-lg px-3 py-2">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-gray-700 dark:text-white">{r.label}</p>
                  <p className="text-sm font-semibold text-brand-green-600">₹{Number(r.amount).toLocaleString('en-IN')}</p>
                </div>
                <p className="text-[11px] text-gray-400 font-mono mb-2">Receipt No: {r.receiptNumber}</p>
                <div className="flex gap-2">
                  <button onClick={() => run(r.receiptNumber, 'view')} disabled={!!busy} className="btn-secondary flex-1 flex items-center justify-center gap-1 text-xs py-1.5 disabled:opacity-50">
                    <span className="material-icons text-base">visibility</span> View
                  </button>
                  <button onClick={() => run(r.receiptNumber, 'print')} disabled={!!busy} className="btn-secondary flex-1 flex items-center justify-center gap-1 text-xs py-1.5 disabled:opacity-50">
                    <span className="material-icons text-base">print</span> Print
                  </button>
                  <button onClick={() => run(r.receiptNumber, 'download')} disabled={!!busy} className="btn-success flex-1 flex items-center justify-center gap-1 text-xs py-1.5 disabled:opacity-50">
                    <span className="material-icons text-base">download</span> PDF
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <button onClick={onNewPayment} className="btn-primary flex-1 flex items-center justify-center gap-2 text-sm">
              <span className="material-icons text-lg">add_circle</span> New Payment
            </button>
            <button onClick={onClose} className="btn-secondary flex-1 text-sm">Close</button>
          </div>
        </div>
      </div>

      {showPreview && receiptData && (
        <ReceiptViewModal data={receiptData} onClose={() => setShowPreview(false)} />
      )}
    </>
  );
}
