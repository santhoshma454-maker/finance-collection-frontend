import React, { useEffect, useMemo, useState } from 'react';
import { getSuretyOptions } from '../../api/loanApi';

export const SURETY_BUSY_MESSAGE =
  'This member is already assigned as a surety for another member and cannot be selected.';

/**
 * Optional "Surety Person" selector: searchable by name, Member ID or mobile number.
 * The borrower is never listed. Members already surety on another active loan are shown
 * greyed out and cannot be selected (the server enforces the same rule independently).
 *
 * Props: value (member id or null), onChange(id|null), borrowerId (loan being created),
 *        loanId (loan being edited), disabled
 */
export default function SuretyPicker({ value, onChange, borrowerId, loanId, disabled, fetchOptions = getSuretyOptions }) {
  const [options, setOptions] = useState([]);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [warning, setWarning] = useState('');

  useEffect(() => {
    let cancelled = false;
    fetchOptions({ borrowerId: borrowerId || undefined, loanId: loanId || undefined })
      .then((data) => { if (!cancelled) setOptions(data); })
      .catch(() => { if (!cancelled) setOptions([]); });
    return () => { cancelled = true; };
  }, [borrowerId, loanId]);

  // The borrower can never be their own surety: drop a stale selection if the borrower changes
  useEffect(() => {
    if (value && options.length > 0 && !options.some((o) => o.id === value)) onChange(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options]);

  const selected = options.find((o) => o.id === value);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) =>
      (o.name || '').toLowerCase().includes(q)
      || (o.memberCode || '').toLowerCase().includes(q)
      || (o.mobileNumber || '').toLowerCase().includes(q));
  }, [options, search]);

  const choose = (o) => {
    if (!o) { setWarning(''); onChange(null); setOpen(false); setSearch(''); return; }
    if (!o.available) { setWarning(SURETY_BUSY_MESSAGE); return; }
    setWarning('');
    onChange(o.id);
    setOpen(false);
    setSearch('');
  };

  return (
    <div className="relative">
      <label className="label-text">Surety Person <span className="text-gray-400 font-normal">(optional)</span></label>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        className="input-field text-left flex items-center justify-between disabled:opacity-60"
      >
        <span className={selected ? 'text-gray-800 dark:text-white' : 'text-gray-400'}>
          {selected ? `${selected.name} (${selected.memberCode}) · ${selected.mobileNumber || 'no mobile'}` : 'No Surety'}
        </span>
        <span className="material-icons text-base text-gray-400">expand_more</span>
      </button>

      {warning && <p className="text-xs text-red-600 mt-1">{warning}</p>}

      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute z-20 mt-1 w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg">
            <div className="p-2 border-b border-gray-100 dark:border-gray-700">
              <input
                autoFocus
                className="input-field"
                placeholder="Search by name, Member ID or mobile..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="max-h-56 overflow-y-auto">
              <button type="button" onClick={() => choose(null)}
                className="w-full text-left px-3 py-2 text-sm text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-700">
                No Surety
              </button>
              {filtered.map((o) => (
                <button
                  type="button"
                  key={o.id}
                  onClick={() => choose(o)}
                  className={`w-full text-left px-3 py-2 text-sm flex justify-between gap-3 ${
                    o.available ? 'hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-800 dark:text-white' : 'text-gray-400 cursor-not-allowed bg-gray-50/60 dark:bg-gray-700/30'
                  }`}
                >
                  <span className="truncate">{o.name} <span className="text-xs text-gray-400">({o.memberCode})</span></span>
                  <span className="text-xs text-gray-400 whitespace-nowrap">
                    {o.available ? (o.mobileNumber || '') : 'Already a surety'}
                  </span>
                </button>
              ))}
              {filtered.length === 0 && <p className="px-3 py-3 text-sm text-gray-400">No matching members.</p>}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
