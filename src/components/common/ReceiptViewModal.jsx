import React, { useEffect, useState, useCallback } from 'react';
import ReceiptView from './ReceiptView';
import { getReceiptView } from '../../api/receiptApi';
import { downloadReceiptSmart } from '../../utils/receiptActions';

/**
 * Toggles the print-isolation body class, prints, then cleans up afterward.
 * `variant` controls page size: 'a4' (default) uses the standard @page rule already
 * in styles/index.css; 'thermal' adds a body class that swaps in an 80mm @page rule
 * for compact/thermal printer output.
 */
export function printReceiptNow(variant = 'a4') {
  document.body.classList.add('printing-receipt');
  if (variant === 'thermal') {
    document.body.classList.add('printing-receipt-thermal');
  }
  const cleanup = () => {
    document.body.classList.remove('printing-receipt');
    document.body.classList.remove('printing-receipt-thermal');
  };
  window.addEventListener('afterprint', cleanup, { once: true });
  // Fallback in case afterprint doesn't fire (some mobile browsers)
  setTimeout(cleanup, 3000);
  window.print();
}

export default function ReceiptViewModal({ receiptNumber, data: initialData, onClose }) {
  const [data, setData] = useState(initialData || null);
  const [loading, setLoading] = useState(!initialData);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(false);
  const [variant, setVariant] = useState('a4');

  const load = useCallback(async () => {
    if (initialData) return;
    setLoading(true);
    setError('');
    try {
      const view = await getReceiptView(receiptNumber);
      setData(view);
    } catch {
      setError('Could not load this receipt.');
    } finally {
      setLoading(false);
    }
  }, [receiptNumber, initialData]);

  useEffect(() => { load(); }, [load]);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadReceiptSmart(data?.receiptNumber || receiptNumber);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-[70] flex items-start sm:items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="bg-gray-100 dark:bg-gray-900 rounded-xl shadow-xl w-full max-w-3xl my-4">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 rounded-t-xl sticky top-0 z-10">
          <h2 className="font-semibold text-gray-800 dark:text-white">Receipt Preview</h2>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex rounded-lg border border-gray-200 dark:border-gray-600 overflow-hidden text-xs">
              <button
                onClick={() => setVariant('a4')}
                className={`px-2.5 py-1.5 ${variant === 'a4' ? 'bg-brand-blue-600 text-white' : 'text-gray-500 dark:text-gray-300'}`}
              >
                A4
              </button>
              <button
                onClick={() => setVariant('thermal')}
                className={`px-2.5 py-1.5 ${variant === 'thermal' ? 'bg-brand-blue-600 text-white' : 'text-gray-500 dark:text-gray-300'}`}
              >
                Compact
              </button>
            </div>
            <button onClick={() => printReceiptNow(variant)} disabled={!data} className="btn-secondary text-xs px-3 py-1.5 flex items-center gap-1 disabled:opacity-50">
              <span className="material-icons text-sm">print</span> Print
            </button>
            <button onClick={handleDownload} disabled={!data || downloading} className="btn-success text-xs px-3 py-1.5 flex items-center gap-1 disabled:opacity-50">
              <span className="material-icons text-sm">download</span> {downloading ? 'Downloading...' : 'Download PDF'}
            </button>
            <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700">
              <span className="material-icons text-lg">close</span>
            </button>
          </div>
        </div>

        <div className="p-3 sm:p-6">
          {loading && <p className="text-sm text-gray-400 text-center py-10">Loading receipt...</p>}
          {error && <p className="text-sm text-red-600 text-center py-10">{error}</p>}
          {data && (
            <div className={`receipt-print-area bg-white rounded-lg shadow-sm overflow-hidden ${variant === 'thermal' ? 'mx-auto' : ''}`}>
              <ReceiptView data={data} variant={variant} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
