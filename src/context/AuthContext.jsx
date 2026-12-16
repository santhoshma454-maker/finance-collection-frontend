import React, { createContext, useContext, useState, useCallback } from 'react';
import { login as loginApi, selectOrganization as selectOrgApi } from '../api/authApi';

const AuthContext = createContext(null);

const read = (key) => {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : null;
  } catch {
    return null;
  }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => read('user'));
  // Currently selected organization: { id, name, logoUrl, orgRole }
  const [organization, setOrganization] = useState(() => read('organization'));
  // Organizations the user may choose from (returned at login)
  const [organizations, setOrganizations] = useState(() => read('organizations') || []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const persistOrgs = (list) => {
    localStorage.setItem('organizations', JSON.stringify(list));
    setOrganizations(list);
  };

  // Ask the backend for an organization-scoped token. The backend decides whether we may.
  const selectOrganization = useCallback(async (organizationId) => {
    const data = await selectOrgApi(organizationId);
    localStorage.setItem('token', data.token);
    const org = {
      id: data.organizationId,
      name: data.organizationName,
      logoUrl: data.organizationLogoUrl,
      orgRole: data.orgRole,
    };
    localStorage.setItem('organization', JSON.stringify(org));
    setOrganization(org);
    return org;
  }, []);

  /** Returns { ok, organizations, autoSelected } */
  const login = useCallback(async (username, password) => {
    setLoading(true);
    setError('');
    try {
      const data = await loginApi(username, password);
      localStorage.setItem('token', data.token);
      localStorage.removeItem('organization');
      setOrganization(null);
      const userData = { username: data.username, role: data.role };
      localStorage.setItem('user', JSON.stringify(userData));
      setUser(userData);
      const orgs = data.organizations || [];
      persistOrgs(orgs);

      if (orgs.length === 1) {
        await selectOrganization(orgs[0].id);
        return { ok: true, organizations: orgs, autoSelected: true };
      }
      return { ok: true, organizations: orgs, autoSelected: false };
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid username or password');
      return { ok: false, organizations: [], autoSelected: false };
    } finally {
      setLoading(false);
    }
  }, [selectOrganization]);

  const logout = useCallback(() => {
    ['token', 'user', 'organization', 'organizations'].forEach((k) => localStorage.removeItem(k));
    setUser(null);
    setOrganization(null);
    setOrganizations([]);
  }, []);

  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  // Staff = read-only Dashboard + Reports. (UI convenience only; the server enforces this.)
  const isStaff = !isSuperAdmin && organization?.orgRole === 'STAFF';
  const isOrgAdmin = isSuperAdmin || organization?.orgRole === 'ORG_ADMIN';

  return (
    <AuthContext.Provider
      value={{
        user, organization, organizations, login, logout, selectOrganization,
        loading, error, isSuperAdmin, isOrgAdmin, isStaff,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
