import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { toTelugu, interpolate } from './translator';

const STORAGE_KEY = 'app_language'; // deliberately NOT cleared on logout: the choice survives sign-out / sign-in
export const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'te', label: 'తెలుగు' },
];

const LanguageContext = createContext(null);

const ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
const SKIP_SELECTOR = '.material-icons, script, style, textarea, [translate="no"], .notranslate';

// original English text for every node/attribute we touched, so switching back restores it exactly
const textStore = new WeakMap();   // Text node -> { orig, applied }
const attrStore = new WeakMap();   // Element -> { [attr]: { orig, applied } }

const skipped = (node) => {
  const el = node.nodeType === 3 ? node.parentElement : node;
  return !el || !!el.closest?.(SKIP_SELECTOR);
};

function processText(node, lang) {
  const cur = node.nodeValue;
  const rec = textStore.get(node);
  // if the node still holds what we wrote, the English original is the stored one; otherwise React wrote new text
  const orig = rec && cur === rec.applied ? rec.orig : cur;
  if (lang === 'te') {
    if (skipped(node)) return;
    const tr = toTelugu(orig);
    if (tr !== orig) {
      textStore.set(node, { orig, applied: tr });
      if (cur !== tr) node.nodeValue = tr;
    } else if (rec) {
      textStore.delete(node);
    }
  } else if (rec && cur === rec.applied) {
    node.nodeValue = rec.orig;
    textStore.delete(node);
  }
}

function processAttr(el, attr, lang) {
  if (!el.getAttribute) return;
  const cur = el.getAttribute(attr);
  if (cur == null) return;
  const all = attrStore.get(el) || {};
  const rec = all[attr];
  const orig = rec && cur === rec.applied ? rec.orig : cur;
  if (lang === 'te') {
    if (skipped(el)) return;
    const tr = toTelugu(orig);
    if (tr !== orig) {
      all[attr] = { orig, applied: tr };
      attrStore.set(el, all);
      if (cur !== tr) el.setAttribute(attr, tr);
    } else if (rec) {
      delete all[attr];
    }
  } else if (rec && cur === rec.applied) {
    el.setAttribute(attr, rec.orig);
    delete all[attr];
  }
}

function processTree(root, lang) {
  if (root.nodeType === 3) { processText(root, lang); return; }
  if (root.nodeType !== 1) return;
  if (lang === 'te' && skipped(root)) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let n = walker.nextNode();
  while (n) { processText(n, lang); n = walker.nextNode(); }
  const sel = ATTRS.map((a) => `[${a}]`).join(',');
  if (root.matches?.(sel)) ATTRS.forEach((a) => processAttr(root, a, lang));
  root.querySelectorAll(sel).forEach((el) => ATTRS.forEach((a) => processAttr(el, a, lang)));
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try { return localStorage.getItem(STORAGE_KEY) === 'te' ? 'te' : 'en'; } catch { return 'en'; }
  });

  const setLang = useCallback((code) => {
    const next = code === 'te' ? 'te' : 'en';
    try { localStorage.setItem(STORAGE_KEY, next); } catch { /* storage unavailable */ }
    setLangState(next);
  }, []);

  // Apply the language to the whole document (all pages, modals, tables, charts) and keep it applied
  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.classList.toggle('lang-te', lang === 'te');
    const appRoot = document.body; // body (not just #root) so portals and the off-screen Telugu receipt host are translated too

    document.title = lang === 'te' ? toTelugu('Finance Collection Manager') : 'Finance Collection Manager';
    processTree(appRoot, lang);

    if (lang !== 'te') return undefined;

    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === 'characterData') processText(m.target, 'te');
        else if (m.type === 'attributes') processAttr(m.target, m.attributeName, 'te');
        else m.addedNodes.forEach((node) => processTree(node, 'te'));
      }
    });
    observer.observe(appRoot, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });

    // native confirm()/alert() dialogs
    const nativeConfirm = window.confirm;
    const nativeAlert = window.alert;
    window.confirm = (msg) => nativeConfirm.call(window, toTelugu(String(msg)));
    window.alert = (msg) => nativeAlert.call(window, toTelugu(String(msg)));

    return () => {
      observer.disconnect();
      window.confirm = nativeConfirm;
      window.alert = nativeAlert;
    };
  }, [lang]);

  const t = useCallback((text, vars) => interpolate(lang === 'te' ? toTelugu(text) : text, vars), [lang]);

  const value = useMemo(() => ({ lang, setLang, t, isTelugu: lang === 'te' }), [lang, setLang, t]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}

/** Current language outside React (print windows, exports). */
export const getStoredLanguage = () => {
  try { return localStorage.getItem(STORAGE_KEY) === 'te' ? 'te' : 'en'; } catch { return 'en'; }
};
