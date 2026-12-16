import axiosInstance from './axiosInstance';
import { getStoredLanguage } from '../i18n/LanguageContext';

export const getMembers = (search = '') =>
  axiosInstance.get('/members', { params: search ? { search } : {} }).then((res) => res.data);

export const getMember = (id) =>
  axiosInstance.get(`/members/${id}`).then((res) => res.data);

export const createMember = (member) =>
  axiosInstance.post('/members', member).then((res) => res.data);

export const updateMember = (id, member) =>
  axiosInstance.put(`/members/${id}`, member).then((res) => res.data);

export const deleteMember = (id) =>
  axiosInstance.delete(`/members/${id}`).then((res) => res.data);

export const getMemberSummary = (id) =>
  axiosInstance.get(`/members/${id}/summary`).then((res) => res.data);

export const downloadMemberStatement = async (id, format = 'excel') => {
  if (getStoredLanguage() === 'te') {
    const { data: report } = await axiosInstance.get(`/members/${id}/statement`, { params: { format: 'json' } });
    const docs = await import('../utils/teluguDocs');
    return format === 'pdf' ? docs.printReport(report) : docs.saveReportAsExcel(report, `member-statement-${id}.xlsx`);
  }
  const res = await axiosInstance.get(`/members/${id}/statement`, { params: { format }, responseType: 'blob' });
  const disposition = res.headers['content-disposition'] || '';
  const match = disposition.match(/filename="?([^"]+)"?/);
  const filename = match ? match[1] : `member-statement-${id}.${format === 'pdf' ? 'pdf' : 'xlsx'}`;
  const url = URL.createObjectURL(res.data);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};
