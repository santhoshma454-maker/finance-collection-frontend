import React, { useState } from 'react';
import { format } from 'date-fns';
import { useLanguage } from '../../i18n/LanguageContext';
import { teluguAmountInWords } from '../../i18n/amountWords';

function formatDateTime(iso) {
  if (!iso) return '-';
  try {
    return format(new Date(iso), 'dd MMM yyyy, hh:mm a');
  } catch {
    return iso;
  }
}

function formatDate(iso) {
  if (!iso) return '-';
  try {
    return format(new Date(iso), 'dd MMM yyyy');
  } catch {
    return iso;
  }
}

function formatAmount(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/**
 * Renders receipt data (matching the backend's ReceiptViewDTO) as a print-ready
 * layout. Used inside the View Receipt modal, the Payment Successful dialog, and the
 * Receipt History page - always the same component so what you see always matches
 * what prints and what downloads as PDF. Supports an A4 layout (default) and a
 * compact 80mm thermal-printer layout via the `variant` prop.
 */
export default function ReceiptView({ data, variant = 'a4' }) {
  const [qrFailed, setQrFailed] = useState(false);
  const { isTelugu } = useLanguage();

  if (!data) return null;

  const thermal = variant === 'thermal';

  const qrPayload = encodeURIComponent(
    `Receipt:${data.receiptNumber}|Member:${data.memberCode}|Total:${data.totalAmount}`
  );
  // Optional QR code - rendered via a public QR image API, so it needs the browser
  // to have internet access. Fails silently (hidden) if it can't load - never blocks
  // or breaks the rest of the receipt.
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=${thermal ? 80 : 110}x${thermal ? 80 : 110}&margin=0&data=${qrPayload}`;

  const hasLoan = data.hasActiveLoan || data.loanAccountNumber != null;
  // Contribution receipts carry no loan data; loan receipts carry no savings data
  const showShare = data.showContributionInfo !== false;
  const showLoanBlock = data.showLoanInfo !== false;

  return (
    <div className={thermal
      ? 'bg-white text-gray-900 mx-auto w-full max-w-[80mm] p-3 text-[11px] leading-snug'
      : 'bg-white text-gray-800 mx-auto w-full max-w-[210mm] p-6 sm:p-10 print:p-0 print:max-w-none'}
    >
      {/* Header: org letterhead */}
      <div className={`flex ${thermal ? 'flex-col items-center text-center gap-1' : 'items-start justify-between gap-4'} pb-3 border-b-2 border-gray-700`}>
        <div className={`flex ${thermal ? 'flex-col items-center' : 'items-center'} gap-3`}>
          {data.organizationLogoUrl ? (
            <img src={data.organizationLogoUrl} alt="" className={thermal ? 'w-10 h-10 object-contain' : 'w-14 h-14 object-contain flex-shrink-0'} />
          ) : (
            <div className={`${thermal ? 'w-10 h-10' : 'w-14 h-14'} rounded-full bg-gradient-to-br from-brand-green-500 to-brand-blue-600 flex items-center justify-center flex-shrink-0`}>
              <span className={`text-white font-bold ${thermal ? 'text-sm' : 'text-xl'}`}>{data.organizationName?.[0] || 'F'}</span>
            </div>
          )}
          <div>
            <p className={thermal ? 'text-sm font-bold' : 'text-xl font-bold'}>{data.organizationName}</p>
            <p className={thermal ? 'text-[9px] text-gray-500' : 'text-xs text-gray-500'}>{data.organizationAddress}</p>
            <p className={thermal ? 'text-[9px] text-gray-500' : 'text-xs text-gray-500'}>{data.organizationPhone}</p>
            {data.organizationRegistrationNumber && (
              <p className={thermal ? 'text-[9px] text-gray-500' : 'text-xs text-gray-500'}>Reg. No: {data.organizationRegistrationNumber}</p>
            )}
          </div>
        </div>
        {!thermal && !qrFailed && (
          <img
            src={qrUrl}
            alt="Receipt QR code"
            className="w-16 h-16 flex-shrink-0 hidden sm:block print:block"
            onError={() => setQrFailed(true)}
          />
        )}
      </div>

      {/* Title + receipt number + date/time */}
      <div className={`flex ${thermal ? 'flex-col gap-0.5 items-center text-center' : 'flex-col sm:flex-row sm:items-end justify-between gap-1'} mt-4 mb-4`}>
        <h2 className={thermal ? 'text-sm font-bold tracking-wide' : 'text-lg font-bold tracking-wide'}>PAYMENT RECEIPT</h2>
        <div className={thermal ? '' : 'text-right'}>
          <p className={thermal ? 'font-semibold' : 'text-sm font-semibold'}>Receipt No: {data.receiptNumber}</p>
          <p className={thermal ? 'text-[9px] text-gray-500' : 'text-xs text-gray-500'}>{formatDateTime(data.paymentDateTime)}</p>
        </div>
      </div>

      {/* Member details */}
      <div className={thermal
        ? 'space-y-0.5 mb-3 border-y border-dashed border-gray-300 py-2'
        : 'grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm mb-4 bg-gray-50 rounded-lg p-4 print:bg-transparent print:border print:border-gray-300'}
      >
        <Field thermal={thermal} label="Receipt Type" value={data.receiptType} />
        <Field thermal={thermal} label="Member ID" value={data.memberCode} />
        <Field thermal={thermal} label="Member Name" value={data.memberName} />
        <Field thermal={thermal} label="Mobile Number" value={data.mobileNumber || '-'} />
      </div>

      {showShare && (
        <div className={thermal ? 'mb-3' : 'mb-4'}>
          <Field thermal={thermal} label="Total Contributions (to date)" value={formatAmount(data.principalOrShareAmount)} />
        </div>
      )}

      {/* Payment details table */}
      <table className={`w-full ${thermal ? 'text-[11px]' : 'text-sm'} mb-2 border-collapse`}>
        <thead>
          <tr className={thermal ? 'border-b border-gray-400' : 'bg-gray-100 print:bg-transparent print:border-b-2 print:border-gray-700'}>
            <th className={`text-left ${thermal ? 'py-1' : 'px-3 py-2'} font-semibold`}>Description</th>
            <th className={`text-right ${thermal ? 'py-1' : 'px-3 py-2'} font-semibold`}>Amount</th>
          </tr>
        </thead>
        <tbody>
          {(data.lineItems || []).map((item, i) => (
            <tr key={i} className="border-b border-gray-100">
              <td className={thermal ? 'py-1' : 'px-3 py-2'}>{item.label}</td>
              <td className={`text-right ${thermal ? 'py-1' : 'px-3 py-2'}`}>{formatAmount(item.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Total */}
      <div className={`flex justify-between items-center border-t-2 border-gray-700 ${thermal ? 'pt-2 mb-1' : 'pt-3 mb-1'}`}>
        <p className={thermal ? 'font-bold text-xs' : 'font-bold text-base'}>Total Collected</p>
        <p className={thermal ? 'font-bold text-xs' : 'font-bold text-base'}>{formatAmount(data.totalAmount)}</p>
      </div>
      <p className={thermal ? 'text-[9px] italic text-gray-500 mb-3' : 'text-xs italic text-gray-500 mb-6'}>
        ({isTelugu ? teluguAmountInWords(data.totalAmount) : data.totalAmountInWords})
      </p>

      {/* Loan Information */}
      {showLoanBlock && (
      <div className={thermal ? 'mb-3 border-t border-dashed border-gray-300 pt-2' : 'mb-6 border-t border-gray-200 pt-4'}>
        <p className={thermal ? 'text-xs font-bold mb-1' : 'font-semibold text-gray-700 mb-3'}>Loan Information</p>
        {hasLoan ? (
          <div className={thermal ? 'space-y-0.5' : 'grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm'}>
            <Field thermal={thermal} label="Loan Account No." value={`L-${String(data.loanAccountNumber).padStart(5, '0')}`} />
            <Field thermal={thermal} label="Loan Start Date" value={formatDate(data.loanStartDate)} />
            <Field thermal={thermal} label="Original Loan Amount" value={formatAmount(data.originalLoanAmount)} />
            <Field thermal={thermal} label="Total Installments" value={data.totalInstallments} />
            <Field thermal={thermal} label="Installments Paid" value={data.installmentsPaid} />
            <Field thermal={thermal} label="Pending Installments" value={data.pendingInstallments} />
            {data.currentInstallmentNumber != null && (
              <Field thermal={thermal} label="Current Installment #" value={data.currentInstallmentNumber} />
            )}
            <Field thermal={thermal} label="Installment Amount" value={formatAmount(data.installmentAmount)} />
            <Field thermal={thermal} label="Interest Rate" value={`${data.interestRate} / ₹100 / month`} />
            <Field thermal={thermal} label="Interest Amount (Total)" value={formatAmount(data.totalInterestAmount)} />
            <Field thermal={thermal} label="Pending Loan Amount" value={formatAmount(data.pendingLoanAmount)} />
            <Field thermal={thermal} label="Next EMI Due Date" value={formatDate(data.nextEmiDueDate)} />
            <Field thermal={thermal} label="Loan Status" value={data.loanStatus} />
          </div>
        ) : (
          <p className={thermal ? 'text-[10px] italic text-gray-500' : 'text-sm italic text-gray-500'}>No Active Loan</p>
        )}
      </div>
      )}

      {/* Payment information */}
      <div className={thermal ? 'space-y-0.5 mb-3 border-t border-dashed border-gray-300 pt-2' : 'grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm mb-8 border-t border-gray-200 pt-4'}>
        <Field thermal={thermal} label="Payment Mode" value={data.paymentMode} />
        {data.transactionReference && (
          <Field thermal={thermal} label="Transaction / Ref. No." value={data.transactionReference} />
        )}
        <Field thermal={thermal} label="Remarks" value={data.remarks || '-'} />
        <Field thermal={thermal} label="Collected By" value={data.collectedBy || '-'} />
      </div>

      {/* Received with thanks */}
      <p className={thermal ? 'text-center font-bold text-xs text-brand-green-700 mb-4' : 'text-center font-semibold text-brand-green-700 mb-10'}>
        Received with thanks
      </p>

      {/* Signature area */}
      {thermal ? (
        <div className="text-center text-[9px] text-gray-500 mt-6">
          <div className="border-t border-gray-400 pt-1 mx-auto w-32">Authorized Signatory</div>
        </div>
      ) : (
        <div className="flex justify-between items-end mt-10 text-xs text-gray-500">
          <div className="text-center">
            <div className="w-40 border-t border-gray-400 pt-1">Member Signature</div>
          </div>
          <div className="text-center">
            <div className="w-24 h-16 border border-dashed border-gray-300 rounded flex items-center justify-center text-[10px] text-gray-300 mb-1">
              Org. Seal
            </div>
          </div>
          <div className="text-center">
            <div className="w-40 border-t border-gray-400 pt-1">
              Authorized Signatory
              {data.collectedBy && <span className="block text-[10px]">{data.collectedBy}</span>}
            </div>
          </div>
        </div>
      )}

      {!qrFailed && thermal && (
        <div className="flex justify-center mt-4">
          <img src={qrUrl} alt="Receipt QR code" className="w-16 h-16" onError={() => setQrFailed(true)} />
        </div>
      )}

      <div className={thermal ? 'text-center mt-4 space-y-0.5' : 'text-center mt-6 space-y-1'}>
        <p className={thermal ? 'text-[8px] text-gray-400' : 'text-[10px] text-gray-400'}>
          Contact: {data.organizationPhone} | {data.organizationAddress}
        </p>
        {data.organizationNotes && (
          <p className={thermal ? 'text-[8px] text-gray-400 italic' : 'text-[10px] text-gray-400 italic'}>{data.organizationNotes}</p>
        )}
        <p className={thermal ? 'text-[8px] text-gray-400 italic' : 'text-[10px] text-gray-400 italic'}>
          This is a system-generated receipt and reflects the exact amounts collected at the time of payment.
        </p>
      </div>
    </div>
  );
}

function Field({ thermal, label, value }) {
  if (thermal) {
    return (
      <div className="flex justify-between gap-2">
        <span className="text-gray-500">{label}</span>
        <span className="font-medium text-right">{value ?? '-'}</span>
      </div>
    );
  }
  return (
    <div>
      <p className="text-gray-400 text-xs">{label}</p>
      <p className="font-medium">{value ?? '-'}</p>
    </div>
  );
}
