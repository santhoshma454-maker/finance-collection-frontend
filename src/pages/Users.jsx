import React, { useEffect, useState, useCallback } from 'react';
import { getUsers, createUser, assignUserToOrganization, removeUserFromOrganization, setUserEnabled } from '../api/organizationApi';
import { getOrganizations } from '../api/organizationApi';
import { useAuth } from '../context/AuthContext';
import { orgRoleLabel } from '../utils/roles';

export default function Users() {
  const { organization, isSuperAdmin, user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [orgs, setOrgs] = useState([]);
  const [form, setForm] = useState(null);
  const [error, setError] = useState('');
  const [showAll, setShowAll] = useState(false);

  const load = useCallback(async () => {
    try {
      setUsers(await getUsers(isSuperAdmin && showAll));
    } catch {
      setError('Failed to load users.');
    }
  }, [isSuperAdmin, showAll]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (isSuperAdmin) getOrganizations().then(setOrgs).catch(() => {});
  }, [isSuperAdmin]);

  const blank = () => ({
    username: '', password: '', displayName: '', globalRole: 'USER',
    organizationId: organization?.id ?? '', orgRole: 'STAFF',
  });

  const save = async (e) => {
    e.preventDefault();
    setError('');
    try {
      // Org Admins: backend ignores organizationId/globalRole and uses their own org.
      await createUser({ ...form, organizationId: form.organizationId ? Number(form.organizationId) : null });
      setForm(null);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create user');
    }
  };

  const remove = async (u) => {
    if (!window.confirm(`Remove ${u.username} from ${organization.name}?`)) return;
    try {
      await removeUserFromOrganization(u.id, organization.id);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not remove user');
    }
  };

  const toggleEnabled = async (u) => {
    const action = u.enabled === false ? 'reactivate' : 'deactivate';
    if (!window.confirm(`Do you want to ${action} ${u.username}?`)) return;
    try {
      await setUserEnabled(u.id, u.enabled === false);
      load();
    } catch (err) {
      setError(err.response?.data?.message || `Could not ${action} user`);
    }
  };

  const changeRole = async (u, orgRole) => {
    try {
      await assignUserToOrganization({ userId: u.id, organizationId: organization.id, orgRole });
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not change role');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-gray-800 dark:text-white">User Management</h1>
        <div className="flex items-center gap-3">
          {isSuperAdmin && (
            <label className="text-sm text-gray-600 dark:text-gray-300 flex items-center gap-1">
              <input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} /> All users
            </label>
          )}
          <button className="btn-primary" onClick={() => setForm(blank())}>+ New User</button>
        </div>
      </div>
      {error && <div className="bg-red-50 text-red-600 text-sm px-3 py-2 rounded-lg border border-red-100">{error}</div>}

      <div className="card overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-gray-500 bg-gray-50 dark:bg-gray-700/50">
            <tr><th className="px-4 py-3">Username</th><th className="px-4 py-3">Name</th><th className="px-4 py-3">Global role</th><th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Role in {organization?.name}</th><th className="px-4 py-3 text-right">Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-700 text-gray-700 dark:text-gray-200">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3 font-medium">{u.username}</td>
                <td className="px-4 py-3">{u.displayName || '-'}</td>
                <td className="px-4 py-3">{u.role}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded-full text-xs ${u.enabled === false ? 'bg-gray-200 text-gray-600' : 'bg-green-100 text-green-700'}`}>
                    {u.enabled === false ? 'Inactive' : 'Active'}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {u.orgRole ? (
                    <select className="input-field py-1" value={u.orgRole} onChange={(e) => changeRole(u, e.target.value)}
                      disabled={u.role === 'SUPER_ADMIN' || u.username === me?.username || (u.orgRole === 'ORG_ADMIN' && !isSuperAdmin)}>
                      {(u.orgRole === 'ORG_ADMIN' || isSuperAdmin) && <option value="ORG_ADMIN">{orgRoleLabel('ORG_ADMIN')}</option>}
                      <option value="CASHIER">{orgRoleLabel('CASHIER')}</option>
                      <option value="STAFF">{orgRoleLabel('STAFF')}</option>
                    </select>
                  ) : '—'}
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap space-x-3">
                  {u.role !== 'SUPER_ADMIN' && u.username !== me?.username && (isSuperAdmin || u.orgRole !== 'ORG_ADMIN') && (
                    <button className="text-amber-600 hover:underline" onClick={() => toggleEnabled(u)}>
                      {u.enabled === false ? 'Reactivate' : 'Deactivate'}
                    </button>
                  )}
                  {u.orgRole && u.role !== 'SUPER_ADMIN' && u.username !== me?.username && (isSuperAdmin || u.orgRole !== 'ORG_ADMIN') && (
                    <button className="text-red-600 hover:underline" onClick={() => remove(u)}>Remove</button>
                  )}
                </td>
              </tr>
            ))}
            {users.length === 0 && <tr><td colSpan="6" className="px-4 py-8 text-center text-gray-400">No users.</td></tr>}
          </tbody>
        </table>
      </div>

      {form && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <form onSubmit={save} className="card w-full max-w-lg space-y-3">
            <h2 className="text-lg font-bold text-gray-800 dark:text-white">New User</h2>
            <div><label className="label-text">Username *</label>
              <input className="input-field" required value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} /></div>
            <div><label className="label-text">Password *</label>
              <input className="input-field" type="password" required minLength={6} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
            <div><label className="label-text">Display Name</label>
              <input className="input-field" value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} /></div>
            {isSuperAdmin && (
              <>
                <div><label className="label-text">Global Role</label>
                  <select className="input-field" value={form.globalRole} onChange={(e) => setForm({ ...form, globalRole: e.target.value })}>
                    <option value="USER">User</option><option value="SUPER_ADMIN">Super Admin</option>
                  </select></div>
                <div><label className="label-text">Organization</label>
                  <select className="input-field" value={form.organizationId} onChange={(e) => setForm({ ...form, organizationId: e.target.value })}>
                    <option value="">— none —</option>
                    {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                  </select></div>
              </>
            )}
            <div><label className="label-text">Role in organization</label>
              <select className="input-field" value={form.orgRole} onChange={(e) => setForm({ ...form, orgRole: e.target.value })}>
                <option value="STAFF">Staff</option>
                <option value="CASHIER">Cashier</option>
                {isSuperAdmin && <option value="ORG_ADMIN">Organization Admin</option>}
              </select></div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn-secondary" onClick={() => setForm(null)}>Cancel</button>
              <button className="btn-primary">Create</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
