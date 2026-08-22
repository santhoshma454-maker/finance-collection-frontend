import React from 'react';

const colorMap = {
  green: 'bg-brand-green-50 text-brand-green-700 dark:bg-brand-green-900/20',
  blue: 'bg-brand-blue-50 text-brand-blue-700 dark:bg-brand-blue-900/20',
  amber: 'bg-amber-50 text-amber-700 dark:bg-amber-900/20',
  red: 'bg-red-50 text-red-700 dark:bg-red-900/20',
  purple: 'bg-purple-50 text-purple-700 dark:bg-purple-900/20',
};

export default function StatCard({ icon, label, value, color = 'blue', suffix = '' }) {
  return (
    <div className="card flex items-center gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${colorMap[color]}`}>
        <span className="material-icons text-2xl">{icon}</span>
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-gray-500 dark:text-gray-400 truncate">{label}</p>
        <p className="text-xl font-bold text-gray-800 dark:text-white truncate">
          {suffix}{value}
        </p>
      </div>
    </div>
  );
}
