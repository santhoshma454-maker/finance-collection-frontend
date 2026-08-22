import React, { useState } from 'react';
import { viewReceipt, downloadReceipt } from '../../api/receiptApi';

export default function ReceiptButtons({ type, id, filename, size = 'sm' }) {
  const [busy, setBusy] = useState(false);

  const handle = async (action) => {
    setBusy(true);
    try {
      if (action === 'view') await viewReceipt(type, id);
      else await downloadReceipt(type, id, filename);
    } catch {
      // silently ignore - the receipt endpoints only fail if the underlying record isn't paid/found
    } finally {
      setBusy(false);
    }
  };

  const iconSize = size === 'sm' ? 'text-base' : 'text-lg';
  const btnSize = size === 'sm' ? 'w-7 h-7' : 'w-9 h-9';

  return (
    <div className="flex items-center gap-1">
      <button
        disabled={busy}
        onClick={() => handle('view')}
        title="View / Print Receipt"
        className={`${btnSize} flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-600 disabled:opacity-40`}
      >
        <span className={`material-icons ${iconSize}`}>print</span>
      </button>
      <button
        disabled={busy}
        onClick={() => handle('download')}
        title="Download Receipt"
        className={`${btnSize} flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-600 disabled:opacity-40`}
      >
        <span className={`material-icons ${iconSize}`}>download</span>
      </button>
    </div>
  );
}
