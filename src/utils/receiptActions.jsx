import React from 'react';
import { createRoot } from 'react-dom/client';
import ReceiptView from '../components/common/ReceiptView';
import axiosInstance from '../api/axiosInstance';
import { getReceiptView, downloadReceiptByNumber, viewReceipt, downloadReceipt } from '../api/receiptApi';
import { isTeluguMode } from './teluguDocs';

/**
 * Server PDFs use built-in PDF fonts, which cannot draw Telugu. In Telugu mode the receipt is therefore rendered by
 * the browser (full Telugu shaping with the bundled Noto Sans Telugu) and sent to the print dialog, where the user
 * chooses a printer or "Save as PDF". English mode keeps the original server-generated PDF.
 */
export async function printReceiptTelugu(receiptNumber) {
  const data = await getReceiptView(receiptNumber);
  const host = document.createElement('div');
  host.className = 'receipt-print-area receipt-offscreen bg-white';
  document.body.appendChild(host);
  const root = createRoot(host);
  root.render(<ReceiptView data={data} variant="a4" />);

  // let React render, the translator run, fonts and the QR image load
  await new Promise((r) => setTimeout(r, 350));
  if (document.fonts?.ready) await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2500))]);
  await Promise.all([...host.querySelectorAll('img')].map((img) => (img.complete ? null
    : new Promise((res) => { img.onload = res; img.onerror = res; setTimeout(res, 2500); }))));

  const cleanup = () => {
    document.body.classList.remove('printing-receipt');
    root.unmount();
    host.remove();
  };
  document.body.classList.add('printing-receipt');
  window.addEventListener('afterprint', cleanup, { once: true });
  setTimeout(() => { if (document.body.contains(host)) cleanup(); }, 120000);
  window.print();
}

export const getEmiReceiptNumber = (emiId) =>
  axiosInstance.get(`/receipts/emi/${emiId}/number`).then((res) => res.data.receiptNumber);

/** Download (English: PDF file, Telugu: print dialog / Save as PDF) for a receipt number. */
export const downloadReceiptSmart = (receiptNumber) =>
  (isTeluguMode() ? printReceiptTelugu(receiptNumber) : downloadReceiptByNumber(receiptNumber));

/** (type,id)-based receipts used by the loan screens: 'emi' resolves its receipt number first in Telugu mode. */
export async function viewReceiptByTypeSmart(type, id) {
  if (isTeluguMode() && type === 'emi') return printReceiptTelugu(await getEmiReceiptNumber(id));
  return viewReceipt(type, id);
}
export async function downloadReceiptByTypeSmart(type, id, filename) {
  if (isTeluguMode() && type === 'emi') return printReceiptTelugu(await getEmiReceiptNumber(id));
  return downloadReceipt(type, id, filename);
}
