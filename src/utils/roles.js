// Organization-level roles. The backend is the source of truth for permissions;
// this file only provides labels for the UI.
export const ORG_ROLE_LABELS = {
  ORG_ADMIN: 'Organization Admin',
  CASHIER: 'Cashier',
  STAFF: 'Staff',
};

export const orgRoleLabel = (role) => ORG_ROLE_LABELS[role] || role || '—';
