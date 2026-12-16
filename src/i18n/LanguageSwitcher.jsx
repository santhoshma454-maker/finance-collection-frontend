import React from 'react';
import { LANGUAGES, useLanguage } from './LanguageContext';

/** English | తెలుగు toggle. Marked translate="no" so the language names themselves are never translated. */
export default function LanguageSwitcher({ className = '' }) {
  const { lang, setLang } = useLanguage();
  return (
    <div translate="no" className={`inline-flex rounded-lg border border-gray-200 dark:border-gray-600 overflow-hidden text-xs font-medium ${className}`} role="group" aria-label="Language">
      {LANGUAGES.map((l) => (
        <button
          key={l.code}
          type="button"
          onClick={() => setLang(l.code)}
          aria-pressed={lang === l.code}
          className={`px-2.5 py-1.5 transition-colors ${lang === l.code
            ? 'bg-brand-blue-600 text-white'
            : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}
