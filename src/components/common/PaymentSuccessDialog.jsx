import React, { useState, useCallback } from 'react';
import ReceiptViewModal, { printReceiptNow } from '../../components/common/ReceiptViewModal';
import { getReceiptView, downloadReceiptByNumber } from '../../api/receiptApi';

export default function PaymentSuccessDialog({ result, onNewPayment, onClose }) {
  const [receiptData, setReceiptData] = useState(null);
  const [loadingAction, setLoadingAction] = useState(''); // '' | 'view' | 'print' | 'download'
  const [showPreview, setShowPreview] = useState(false);
  const [error, setError] = useState('');

  const ensureReceiptData = useCallback(async () => {
    if (receiptData) return receiptData;
    const view = await getReceiptView(result.receiptNumber);
    setReceiptData(view);
    return view;
  }, [receiptData, result.receiptNumber]);

  const handleView = async () => {
    setError('');
    setLoadingAction('view');
    try {
      await ensureReceiptData();
      setShowPreview(true);
    } catch {
      setError('Could not load the receipt for preview.');
    } finally {
      setLoadingAction('');
    }
  };

  const handlePrint = async () => {
    setError('');
    setLoadingAction('print');
    try {
      await ensureReceiptData();
      setShowPreview(true);
      // Give the preview a tick to mount before triggering print
      setTimeout(() => printReceiptNow(), 150);
    } catch {
      setError('Could not load the receipt to print.');
    } finally {
      setLoadingAction('');
    }
  };

  const handleDownload = async () => {
    setError('');
    setLoadingAction('download');
    try {
      await downloadReceiptByNumber(result.receiptNumber);
    } catch {
      setError('Could not download the receipt PDF.');
    } finally {
      setLoadingAction('');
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
          <p className="text-2xl font-bold text-brand-green-600 mb-1">₹{Number(result.totalAmount).toLocaleString('en-IN')}</p>
          <p className="text-xs text-gray-400 font-mono mb-5">Receipt No: {result.receiptNumber}</p>

          {error && <div className="bg-red-50 text-red-600 text-xs px-3 py-2 rounded-lg mb-4">{error}</div>}

          <div className="space-y-2">
            <button onClick={handleView} disabled={!!loadingAction} className="btn-secondary w-full flex items-center justify-center gap-2 text-sm disabled:opacity-50">
              <span className="material-icons text-lg">visibility</span>
              {loadingAction === 'view' ? 'Loading...' : 'View Receipt'}
            </button>
            <button onClick={handlePrint} disabled={!!loadingAction} className="btn-secondary w-full flex items-center justify-center gap-2 text-sm disabled:opacity-50">
              <span className="material-icons text-lg">print</span>
              {loadingAction === 'print' ? 'Preparing...' : 'Print Receipt'}
            </button>
            <button onClick={handleDownload} disabled={!!loadingAction} className="btn-success w-full flex items-center justify-center gap-2 text-sm disabled:opacity-50">
              <span className="material-icons text-lg">download</span>
              {loadingAction === 'download' ? 'Downloading...' : 'Download Receipt (PDF)'}
            </button>

            <div className="flex gap-2 pt-2">
              <button onClick={onNewPayment} className="btn-primary flex-1 flex items-center justify-center gap-2 text-sm">
                <span className="material-icons text-lg">add_circle</span> New Payment
              </button>
              <button onClick={onClose} className="btn-secondary flex-1 text-sm">
                Close
              </button>
            </div>
          </div>
        </div>
      </div>

      {showPreview && receiptData && (
        <ReceiptViewModal data={receiptData} onClose={() => setShowPreview(false)} />
      )}
    </>
  );
}
