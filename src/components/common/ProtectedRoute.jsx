import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

/**
 * requireOrg   - page needs an organization to be selected (all tenant data pages)
 * superAdmin   - only SUPER_ADMIN
 * orgAdmin     - SUPER_ADMIN or ORG_ADMIN of the selected organization
 * These checks only hide UI; the backend enforces every rule independently.
 */
export default function ProtectedRoute({ children, requireOrg = true, superAdmin = false, orgAdmin = false, allowStaff = false }) {
  const { user, organization, isSuperAdmin, isOrgAdmin, isStaff } = useAuth();
  const token = localStorage.getItem('token');

  if (!user || !token) return <Navigate to="/login" replace />;
  // Staff may only open routes that explicitly opt in (Dashboard, Reports); every other route is refused
  if (isStaff && !allowStaff) return <Navigate to="/dashboard" replace />;
  if (superAdmin && !isSuperAdmin) return <Navigate to="/dashboard" replace />;
  if (orgAdmin && !isOrgAdmin) return <Navigate to="/dashboard" replace />;
  if (requireOrg && !organization) {
    return <Navigate to="/select-organization" replace />;
  }
  return children;
}
