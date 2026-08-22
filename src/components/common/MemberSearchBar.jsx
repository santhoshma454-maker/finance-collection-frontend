import React, { useState } from 'react';
import { getMembers } from '../../api/memberApi';

export default function MemberSearchBar({ onSelect, placeholder = 'Search by Member ID, Name, or Mobile Number...' }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const handleSearch = async (e) => {
    const value = e.target.value;
    setQuery(value);
    if (value.trim().length < 2) {
      setResults([]);
      setSearched(false);
      return;
    }
    setLoading(true);
    try {
      const data = await getMembers(value.trim());
      setResults(data);
      setSearched(true);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = (member) => {
    setQuery('');
    setResults([]);
    setSearched(false);
    onSelect(member);
  };

  return (
    <div className="relative">
      <div className="relative">
        <span className="material-icons absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg">search</span>
        <input
          className="input-field pl-9"
          value={query}
          onChange={handleSearch}
          placeholder={placeholder}
        />
      </div>

      {query.trim().length >= 2 && (
        <div className="absolute top-full mt-1 w-full bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-lg shadow-lg overflow-hidden z-10 max-h-72 overflow-y-auto">
          {loading ? (
            <p className="text-sm text-gray-400 px-3 py-3">Searching...</p>
          ) : results.length === 0 && searched ? (
            <p className="text-sm text-gray-400 px-3 py-3">No members found.</p>
          ) : (
            results.map((m) => (
              <button
                key={m.id}
                onClick={() => handleSelect(m)}
                className="w-full text-left px-3 py-2.5 hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center justify-between text-sm border-b border-gray-50 dark:border-gray-700 last:border-0"
              >
                <div>
                  <p className="font-medium text-gray-800 dark:text-white">{m.name}</p>
                  <p className="text-xs text-gray-400">{m.mobileNumber || 'No mobile on file'}</p>
                </div>
                <span className="text-xs font-mono text-gray-400">{m.memberCode}</span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
