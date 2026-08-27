import React from 'react';
import { NavLink } from 'react-router-dom';

const navItems = [
  { to: '/dashboard', icon: 'dashboard', label: 'Dashboard' },
  { to: '/members', icon: 'groups', label: 'Members' },
  { to: '/payments', icon: 'payments', label: 'Monthly Payments' },
  { to: '/loans', icon: 'account_balance', label: 'Loan Management' },
  { to: '/loan-update', icon: 'edit_note', label: 'Loan Update' },
  { to: '/existing-loan-member', icon: 'history_edu', label: 'Existing Loan Member' },
  { to: '/payment-collection', icon: 'point_of_sale', label: 'Payment Collection' },
  { to: '/receipt-history', icon: 'receipt_long', label: 'Receipt History' },
  { to: '/member-summary', icon: 'summarize', label: 'Member Summary' },
  { to: '/reports', icon: 'bar_chart', label: 'Reports' },
];

export default function Sidebar({ open, onClose }) {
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
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-brand-green-500 to-brand-blue-600 flex items-center justify-center">
            <span className="material-icons text-white text-xl">savings</span>
          </div>
          <div>
            <p className="font-bold text-gray-800 dark:text-white leading-tight text-sm">Finance Collect</p>
            <p className="text-[11px] text-gray-400">Management System</p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => (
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
          v1.1.0 &middot; All core + finance modules
        </div>
      </aside>
    </>
  );
}
