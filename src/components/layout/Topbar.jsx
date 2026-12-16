import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import OrganizationSwitcher from './OrganizationSwitcher';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import LanguageSwitcher from '../../i18n/LanguageSwitcher';
import { getMembers } from '../../api/memberApi';
import { getNotifications } from '../../api/notificationApi';

const severityStyle = {
  INFO: 'bg-brand-blue-50 text-brand-blue-700 border-brand-blue-100',
  WARNING: 'bg-amber-50 text-amber-700 border-amber-100',
  CRITICAL: 'bg-red-50 text-red-700 border-red-100',
};

const severityIcon = {
  INFO: 'event',
  WARNING: 'pending_actions',
  CRITICAL: 'warning',
};

export default function Topbar({ onMenuClick }) {
  const { user, logout, organization, isStaff } = useAuth();
  const { dark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [showResults, setShowResults] = useState(false);

  const [alerts, setAlerts] = useState([]);
  const [showAlerts, setShowAlerts] = useState(false);

  const loadAlerts = useCallback(() => {
    if (!organization || isStaff) { setAlerts([]); return; } // Staff has no access to notifications
    getNotifications().then(setAlerts).catch(() => {});
  }, [organization, isStaff]);

  useEffect(() => {
    loadAlerts();
    const interval = setInterval(loadAlerts, 60000);
    return () => clearInterval(interval);
  }, [loadAlerts]);

  const handleSearch = async (e) => {
    const value = e.target.value;
    setQuery(value);
    if (!organization || isStaff || value.trim().length < 2) {
      setResults([]);
      setShowResults(false);
      return;
    }
    try {
      const data = await getMembers(value.trim());
      setResults(data.slice(0, 6));
      setShowResults(true);
    } catch {
      setResults([]);
    }
  };

  const handleSelect = (id) => {
    setShowResults(false);
    setQuery('');
    navigate(`/members?highlight=${id}`);
  };

  const handleAlertClick = (alert) => {
    setShowAlerts(false);
    if (alert.linkTo) navigate(alert.linkTo);
  };

  return (
    <header className="sticky top-0 z-20 h-16 bg-white/90 dark:bg-gray-800/90 backdrop-blur border-b border-gray-100 dark:border-gray-700 flex items-center justify-between px-4 lg:px-6 gap-4">
      <div className="flex items-center gap-3 flex-1">
        <button onClick={onMenuClick} className="lg:hidden text-gray-500">
          <span className="material-icons">menu</span>
        </button>

        {isStaff ? <div className="flex-1" /> : (
        <div className="relative flex-1 max-w-md">
          <span className="material-icons absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg">search</span>
          <input
            value={query}
            onChange={handleSearch}
            onFocus={() => query.trim().length >= 2 && setShowResults(true)}
            onBlur={() => setTimeout(() => setShowResults(false), 150)}
            placeholder="Search member name, ID, mobile..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue-500"
          />
          {showResults && results.length > 0 && (
            <div className="absolute top-full mt-1 w-full bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-lg shadow-lg overflow-hidden">
              {results.map((m) => (
                <button
                  key={m.id}
                  onClick={() => handleSelect(m.id)}
                  className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 dark:hover:bg-gray-700 flex justify-between"
                >
                  <span className="text-gray-800 dark:text-white">{m.name}</span>
                  <span className="text-gray-400 text-xs">{m.memberCode}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        )}
      </div>

      <div className="flex items-center gap-3">
        <OrganizationSwitcher />
        {!isStaff && (
        <div className="relative">
          <button
            onClick={() => setShowAlerts((s) => !s)}
            className="w-9 h-9 flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 dark:text-gray-300 relative"
            title="Notifications"
          >
            <span className="material-icons text-lg">notifications</span>
            {alerts.length > 0 && (
              <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                {alerts.length > 9 ? '9+' : alerts.length}
              </span>
            )}
          </button>

          {showAlerts && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setShowAlerts(false)} />
              <div className="absolute right-0 top-full mt-2 w-80 bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-lg shadow-lg z-40 overflow-hidden">
                <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-700">
                  <p className="text-sm font-semibold text-gray-800 dark:text-white">Alerts</p>
                </div>
                {alerts.length === 0 ? (
                  <p className="text-sm text-gray-400 px-4 py-6 text-center">All caught up — no alerts.</p>
                ) : (
                  <div className="max-h-80 overflow-y-auto divide-y divide-gray-100 dark:divide-gray-700">
                    {alerts.map((a) => (
                      <button
                        key={a.type}
                        onClick={() => handleAlertClick(a)}
                        className={`w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-gray-50 dark:hover:bg-gray-700 border-l-4 ${severityStyle[a.severity]}`}
                      >
                        <span className="material-icons text-base mt-0.5">{severityIcon[a.severity]}</span>
                        <span className="text-sm text-gray-700 dark:text-gray-200">{a.message}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
        )}

        <LanguageSwitcher />

        <button
          onClick={toggleTheme}
          className="w-9 h-9 flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 dark:text-gray-300"
          title="Toggle dark/light mode"
        >
          <span className="material-icons text-lg">{dark ? 'light_mode' : 'dark_mode'}</span>
        </button>

        <div className="flex items-center gap-2 pl-3 border-l border-gray-200 dark:border-gray-700">
          <div className="w-8 h-8 rounded-full bg-brand-blue-600 text-white flex items-center justify-center text-sm font-semibold">
            {user?.username?.[0]?.toUpperCase() || 'A'}
          </div>
          <div className="hidden sm:block leading-tight">
            <p className="text-sm font-medium text-gray-800 dark:text-white">{user?.username}</p>
            <p className="text-[11px] text-gray-400">{user?.role}</p>
          </div>
          <button
            onClick={logout}
            title="Logout"
            className="ml-2 w-9 h-9 flex items-center justify-center rounded-lg text-gray-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20"
          >
            <span className="material-icons text-lg">logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}
