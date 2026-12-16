import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const navItems = [
  { to: '/dashboard', icon: 'dashboard', label: 'Dashboard', staff: true },
  { to: '/members', icon: 'groups', label: 'Members' },
  { to: '/payments', icon: 'payments', label: 'Monthly Payments' },
  { to: '/loans', icon: 'account_balance', label: 'Loan Management' },
  { to: '/special-loans', icon: 'star', label: 'Special Loan' },
  { to: '/loan-update', icon: 'edit_note', label: 'Loan Update' },
  { to: '/existing-loan-member', icon: 'history_edu', label: 'Existing Loan Member' },
  { to: '/payment-collection', icon: 'point_of_sale', label: 'Payment Collection' },
  { to: '/receipt-history', icon: 'receipt_long', label: 'Receipt History' },
  { to: '/member-summary', icon: 'summarize', label: 'Member Summary' },
  { to: '/reports', icon: 'bar_chart', label: 'Reports', staff: true },
  { to: '/organization-settings', icon: 'tune', label: 'Org Settings', orgAdmin: true },
  { to: '/users', icon: 'manage_accounts', label: 'Users', orgAdmin: true },
  { to: '/super-dashboard', icon: 'admin_panel_settings', label: 'Super Admin Dashboard', superAdmin: true },
  { to: '/organizations', icon: 'domain', label: 'Organizations', superAdmin: true },
];

export default function Sidebar({ open, onClose }) {
  const { organization, isSuperAdmin, isOrgAdmin, isStaff } = useAuth();
  const items = navItems.filter((i) => {
    if (isStaff) return !!i.staff; // Staff sees Dashboard and Reports only
    if (i.superAdmin) return isSuperAdmin;
    if (i.orgAdmin) return isOrgAdmin && !!organization;
    return !!organization; // tenant pages need a selected organization
  });
  return (
    <>
      {open && (
        <div
          className="fixed inset-0 bg-black/40 z-30 lg:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={`fixed lg:sticky top-0 left-0 h-screen w-64 bg-white dark:bg-gray-800 border-r border-gray-100 dark:border-gray-700 z-40 transform transition-transform duration-200 flex flex-col
        ${open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="flex items-center gap-2 px-5 h-16 border-b border-gray-100 dark:border-gray-700 flex-shrink-0">
          {organization?.logoUrl ? (
            <img src={organization.logoUrl} alt="" className="w-9 h-9 rounded-lg object-contain bg-white" />
          ) : (
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-brand-green-500 to-brand-blue-600 flex items-center justify-center flex-shrink-0">
              <span className="material-icons text-white text-xl">savings</span>
            </div>
          )}
          <div className="min-w-0">
            <p className="font-bold text-gray-800 dark:text-white leading-tight text-sm truncate">{organization?.name || 'Finance Collect'}</p>
            <p className="text-[11px] text-gray-400">Management System</p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors
                ${isActive
                  ? 'bg-brand-blue-600 text-white shadow-sm'
                  : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'}`
              }
            >
              <span className="material-icons text-lg">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-gray-100 dark:border-gray-700 text-[11px] text-gray-400">
          v2.0.0 &middot; Multi-organization
        </div>
      </aside>
    </>
  );
}
