import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getMembers, createMember, updateMember, deleteMember } from '../api/memberApi';
import MemberFormModal from './MemberFormModal';
import MemberProfileModal from './MemberProfileModal';

export default function Members() {
  const [searchParams] = useSearchParams();
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [showForm, setShowForm] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [viewingMember, setViewingMember] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async (search = '') => {
    setLoading(true);
    try {
      const data = await getMembers(search);
      setMembers(data);
    } catch {
      setError('Failed to load members. Check that the backend is running.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const highlightId = searchParams.get('highlight');
    if (highlightId && members.length > 0) {
      const m = members.find((mem) => String(mem.id) === highlightId);
      if (m) setViewingMember(m);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [members]);

  const handleSearch = (e) => {
    const value = e.target.value;
    setQuery(value);
    load(value);
  };

  const filteredMembers = members.filter((m) =>
    statusFilter === 'ALL' ? true : m.status === statusFilter
  );

  const handleSave = async (formData) => {
    if (editingMember) {
      await updateMember(editingMember.id, formData);
    } else {
      await createMember(formData);
    }
    setShowForm(false);
    setEditingMember(null);
    load(query);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMember(deleteTarget.id);
      setDeleteTarget(null);
      load(query);
    } catch {
      setError('Failed to delete member');
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white">Member Management</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">{members.length} total members</p>
        </div>
        <button onClick={() => { setEditingMember(null); setShowForm(true); }} className="btn-primary flex items-center gap-2">
          <span className="material-icons text-lg">person_add</span> Add Member
        </button>
      </div>

      {error && <div className="card text-red-600 text-sm">{error}</div>}

      <div className="card">
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="relative flex-1">
            <span className="material-icons absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg">search</span>
            <input
              className="input-field pl-9"
              placeholder="Search by name, ID or mobile number..."
              value={query}
              onChange={handleSearch}
            />
          </div>
          <select className="input-field sm:w-44" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="ALL">All Status</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>

        {loading ? (
          <p className="text-sm text-gray-400 py-8 text-center">Loading members...</p>
        ) : filteredMembers.length === 0 ? (
          <p className="text-sm text-gray-400 py-8 text-center">No members found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 dark:text-gray-400 text-xs uppercase border-b border-gray-100 dark:border-gray-700">
                  <th className="py-3 px-2">Member ID</th>
                  <th className="py-3 px-2">Name</th>
                  <th className="py-3 px-2">Mobile</th>
                  <th className="py-3 px-2">Joining Date</th>
                  <th className="py-3 px-2">Status</th>
                  <th className="py-3 px-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredMembers.map((m) => (
                  <tr key={m.id} className="border-b border-gray-50 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/40">
                    <td className="py-3 px-2 font-mono text-xs text-gray-500">{m.memberCode}</td>
                    <td className="py-3 px-2 font-medium text-gray-800 dark:text-white">{m.name}</td>
                    <td className="py-3 px-2 text-gray-600 dark:text-gray-300">{m.mobileNumber || '-'}</td>
                    <td className="py-3 px-2 text-gray-600 dark:text-gray-300">{m.joiningDate || '-'}</td>
                    <td className="py-3 px-2">
                      <span className={m.status === 'ACTIVE' ? 'badge-active' : 'badge-inactive'}>{m.status}</span>
                    </td>
                    <td className="py-3 px-2">
                      <div className="flex justify-end gap-1">
                        <button onClick={() => setViewingMember(m)} title="View Profile" className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-600">
                          <span className="material-icons text-lg">visibility</span>
                        </button>
                        <button onClick={() => { setEditingMember(m); setShowForm(true); }} title="Edit" className="w-8 h-8 flex items-center justify-center rounded-lg text-brand-blue-600 hover:bg-brand-blue-50 dark:hover:bg-brand-blue-900/20">
                          <span className="material-icons text-lg">edit</span>
                        </button>
                        <button onClick={() => setDeleteTarget(m)} title="Delete" className="w-8 h-8 flex items-center justify-center rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20">
                          <span className="material-icons text-lg">delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showForm && (
        <MemberFormModal
          member={editingMember}
          onClose={() => { setShowForm(false); setEditingMember(null); }}
          onSave={handleSave}
        />
      )}

      {viewingMember && (
        <MemberProfileModal member={viewingMember} onClose={() => setViewingMember(null)} />
      )}

      {deleteTarget && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-sm p-5">
            <h2 className="font-semibold text-gray-800 dark:text-white mb-2">Delete Member?</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-5">
              This will permanently remove <span className="font-medium">{deleteTarget.name}</span> and their payment history. This cannot be undone.
            </p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setDeleteTarget(null)} className="btn-secondary">Cancel</button>
              <button onClick={handleDelete} className="btn-danger px-4 py-2">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
