import React, { useState } from 'react';
import { viewReceiptByTypeSmart, downloadReceiptByTypeSmart } from '../../utils/receiptActions';

/**
 * Print + Download icons. By default they open / save the PDF receipt for (type, id).
 * onPrint / onDownload can override either action (used by Loan Details for the loan statement).
 * Failures are shown to the user instead of being swallowed.
 */
export default function ReceiptButtons({ type, id, filename, size = 'sm', onPrint, onDownload, onDone }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handle = async (action) => {
    setBusy(true);
    setError('');
    try {
      if (action === 'view') await (onPrint ? onPrint() : viewReceiptByTypeSmart(type, id));
      else await (onDownload ? onDownload() : downloadReceiptByTypeSmart(type, id, filename));
      onDone?.();
    } catch (e) {
      setError(e?.message || 'Could not generate the receipt.');
      setTimeout(() => setError(''), 6000);
    } finally {
      setBusy(false);
    }
  };

  const iconSize = size === 'sm' ? 'text-base' : 'text-lg';
  const btnSize = size === 'sm' ? 'w-7 h-7' : 'w-9 h-9';

  return (
    <div className="relative flex items-center gap-1">
      <button
        disabled={busy}
        onClick={() => handle('view')}
        title={onPrint ? 'Print Loan Statement' : 'View / Print Receipt'}
        className={`${btnSize} flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-600 disabled:opacity-40`}
      >
        <span className={`material-icons ${iconSize}`}>print</span>
      </button>
      <button
        disabled={busy}
        onClick={() => handle('download')}
        title={onDownload ? 'Download Loan Statement' : 'Download Receipt'}
        className={`${btnSize} flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-600 disabled:opacity-40`}
      >
        <span className={`material-icons ${iconSize}`}>download</span>
      </button>
      {error && (
        <div role="alert" className="absolute right-0 top-full mt-1 z-30 w-56 bg-red-50 text-red-700 border border-red-200 text-[11px] rounded-lg px-2 py-1.5 shadow">
          {error}
        </div>
      )}
    </div>
  );
}
