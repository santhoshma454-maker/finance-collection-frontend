import React, { useState } from 'react';
import { format } from 'date-fns';

function formatDateTime(iso) {
  if (!iso) return '-';
  try {
    return format(new Date(iso), 'dd MMM yyyy, hh:mm a');
  } catch {
    return iso;
  }
}

function formatAmount(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/**
 * Renders receipt data (matching the backend's ReceiptViewDTO) as a print-ready A4
 * layout. Used inside the View Receipt modal, the Payment Successful dialog, and the
 * Receipt History page - always the same component so what you see always matches
 * what prints and what downloads as PDF.
 */
export default function ReceiptView({ data }) {
  const [qrFailed, setQrFailed] = useState(false);

  if (!data) return null;

  const qrPayload = encodeURIComponent(
    `Receipt:${data.receiptNumber}|Member:${data.memberCode}|Total:${data.totalAmount}`
  );
  // Optional QR code - rendered via a public QR image API, so it needs the browser
  // to have internet access. Fails silently (hidden) if it can't load - never blocks
  // or breaks the rest of the receipt.
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=110x110&margin=0&data=${qrPayload}`;

  return (
    <div className="bg-white text-gray-800 mx-auto w-full max-w-[210mm] p-6 sm:p-10 print:p-0 print:max-w-none">
      {/* Header: org letterhead */}
      <div className="flex items-start justify-between gap-4 pb-4 border-b-2 border-gray-700">
        <div className="flex items-center gap-3">
          {data.organizationLogoUrl ? (
            <img src={data.organizationLogoUrl} alt="" className="w-14 h-14 object-contain flex-shrink-0" />
          ) : (
            <div className="w-14 h-14 rounded-full bg-gradient-to-br from-brand-green-500 to-brand-blue-600 flex items-center justify-center flex-shrink-0">
              <span className="text-white text-xl font-bold">{data.organizationName?.[0] || 'F'}</span>
            </div>
          )}
          <div>
            <p className="text-xl font-bold">{data.organizationName}</p>
            <p className="text-xs text-gray-500">{data.organizationAddress}</p>
            <p className="text-xs text-gray-500">{data.organizationPhone}</p>
          </div>
        </div>
        {!qrFailed && (
          <img
            src={qrUrl}
            alt="Receipt QR code"
            className="w-16 h-16 flex-shrink-0 hidden sm:block print:block"
            onError={() => setQrFailed(true)}
          />
        )}
      </div>

      {/* Title + receipt number + date/time */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-1 mt-5 mb-5">
        <h2 className="text-lg font-bold tracking-wide">PAYMENT RECEIPT</h2>
        <div className="text-right">
          <p className="text-sm font-semibold">Receipt No: {data.receiptNumber}</p>
          <p className="text-xs text-gray-500">Payment Date &amp; Time: {formatDateTime(data.paymentDateTime)}</p>
        </div>
      </div>

      {/* Member details */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm mb-6 bg-gray-50 rounded-lg p-4 print:bg-transparent print:border print:border-gray-300">
        <div>
          <p className="text-gray-400 text-xs">Receipt Type</p>
          <p className="font-medium">{data.receiptType}</p>
        </div>
        <div>
          <p className="text-gray-400 text-xs">Member ID</p>
          <p className="font-medium">{data.memberCode}</p>
        </div>
        <div>
          <p className="text-gray-400 text-xs">Member Name</p>
          <p className="font-medium">{data.memberName}</p>
        </div>
        <div>
          <p className="text-gray-400 text-xs">Mobile Number</p>
          <p className="font-medium">{data.mobileNumber || '-'}</p>
        </div>
      </div>

      {/* Line items */}
      <table className="w-full text-sm mb-2 border-collapse">
        <thead>
          <tr className="bg-gray-100 print:bg-transparent print:border-b-2 print:border-gray-700">
            <th className="text-left px-3 py-2 font-semibold">Description</th>
            <th className="text-right px-3 py-2 font-semibold">Amount</th>
          </tr>
        </thead>
        <tbody>
          {(data.lineItems || []).map((item, i) => (
            <tr key={i} className="border-b border-gray-100">
              <td className="px-3 py-2">{item.label}</td>
              <td className="px-3 py-2 text-right">{formatAmount(item.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Total */}
      <div className="flex justify-between items-center border-t-2 border-gray-700 pt-3 mb-6">
        <p className="font-bold text-base">Total Amount Collected</p>
        <p className="font-bold text-base">{formatAmount(data.totalAmount)}</p>
      </div>

      {/* Payment mode / remarks / collected by */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm mb-8">
        <div>
          <p className="text-gray-400 text-xs">Payment Mode</p>
          <p className="font-medium">{data.paymentMode}</p>
        </div>
        <div>
          <p className="text-gray-400 text-xs">Remarks</p>
          <p className="font-medium">{data.remarks || '-'}</p>
        </div>
        <div>
          <p className="text-gray-400 text-xs">Collected By</p>
          <p className="font-medium">{data.collectedBy || '-'}</p>
        </div>
      </div>

      {/* Thank you */}
      <p className="text-center font-semibold text-brand-green-700 mb-10">Thank you for your payment!</p>

      {/* Signature area */}
      <div className="flex justify-between items-end mt-16 text-xs text-gray-500">
        <div className="text-center">
          <div className="w-40 border-t border-gray-400 pt-1">Member Signature</div>
        </div>
        <div className="text-center">
          <div className="w-40 border-t border-gray-400 pt-1">Authorized Signatory</div>
        </div>
      </div>

      <p className="text-center text-[10px] text-gray-400 mt-6 italic">
        This is a system-generated receipt and reflects the exact amounts collected at the time of payment.
      </p>
    </div>
  );
}
