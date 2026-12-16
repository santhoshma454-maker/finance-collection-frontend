import axiosInstance from './axiosInstance';

// Error bodies of a blob request arrive as a Blob - read the server's message out of it
export const blobErrorMessage = async (err, fallback) => {
  try {
    const data = err?.response?.data;
    if (data instanceof Blob) {
      const json = JSON.parse(await data.text());
      if (json?.message) return json.message;
    }
    if (data?.message) return data.message;
  } catch { /* fall through */ }
  return fallback;
};

const fetchReceiptBlob = async (type, id) => {
  try {
    const res = await axiosInstance.get(`/receipts/${type}/${id}`, { responseType: 'blob' });
    return res.data;
  } catch (err) {
    throw new Error(await blobErrorMessage(err, 'Receipt could not be generated.'));
  }
};

export const viewReceipt = async (type, id) => {
  const blob = await fetchReceiptBlob(type, id);
  const url = URL.createObjectURL(blob);
  window.open(url, '_blank');
  // revoke a little later so the new tab has time to load it
  setTimeout(() => URL.revokeObjectURL(url), 30000);
};

export const downloadReceipt = async (type, id, filename) => {
  const blob = await fetchReceiptBlob(type, id);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename || `receipt-${type}-${id}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};

// --- Unified receipt-by-number API (works for any receipt: Payment Collection,
// standalone contribution, standalone EMI, or loan disbursement) ---

export const getReceiptView = (receiptNumber) =>
  axiosInstance.get(`/receipts/${receiptNumber}/view`).then((res) => res.data);

const fetchReceiptPdfBlob = (receiptNumber) =>
  axiosInstance.get(`/receipts/${receiptNumber}/pdf`, { responseType: 'blob' }).then((res) => res.data);

export const viewReceiptByNumber = async (receiptNumber) => {
  const blob = await fetchReceiptPdfBlob(receiptNumber);
  const url = URL.createObjectURL(blob);
  window.open(url, '_blank');
  setTimeout(() => URL.revokeObjectURL(url), 30000);
};

export const downloadReceiptByNumber = async (receiptNumber) => {
  const blob = await fetchReceiptPdfBlob(receiptNumber);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `receipt-${receiptNumber}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};

export const getReceiptHistory = (params = {}) =>
  axiosInstance.get('/receipts/history', { params }).then((res) => res.data);
