'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { translations } from '@/lib/data/translations';
import {
  IndianLanguageCode,
  IndianLanguageMeta,
  SUPPORTED_INDIAN_LANGUAGES,
  INDIAN_LANGUAGE_TRANSLATIONS,
  isValidIndianLanguage,
} from '@/lib/data/indianLanguages';

export type Language = IndianLanguageCode;
export { SUPPORTED_INDIAN_LANGUAGES };
export type { IndianLanguageMeta };

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  supportedLanguages: IndianLanguageMeta[];
  t: (key: string, fallback?: string) => string;
}

const STORAGE_KEY_LANG = 'jaldrishti_language_v1';

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

const warnedMissingKeys = new Set<string>();
function warnMissingKey(key: string, language: Language): void {
  if (process.env.NODE_ENV === 'production') return;
  if (language !== 'en' && language !== 'hi') return;
  const id = `${language}:${key}`;
  if (warnedMissingKeys.has(id)) return;
  warnedMissingKeys.add(id);
  console.warn(`[i18n] Missing "${language}" translation for key "${key}"; using fallback.`);
}

/**
 * Patches Node.prototype.removeChild and Node.prototype.insertBefore so that
 * full-page DOM translation wrappers (<font>) never cause React reconciliation crashes
 * when switching tabs or updating state.
 */
let domPatchApplied = false;
function applyDomTranslationSafetyPatch() {
  if (typeof window === 'undefined' || domPatchApplied || typeof Node === 'undefined') return;
  domPatchApplied = true;

  const originalRemoveChild = Node.prototype.removeChild;
  Node.prototype.removeChild = function <T extends Node>(child: T): T {
    if (child.parentNode !== this) {
      return child;
    }
    return originalRemoveChild.call(this, child) as T;
  };

  const originalInsertBefore = Node.prototype.insertBefore;
  Node.prototype.insertBefore = function <T extends Node>(newNode: T, referenceNode: Node | null): T {
    if (referenceNode && referenceNode.parentNode !== this) {
      return newNode;
    }
    return originalInsertBefore.call(this, newNode, referenceNode) as T;
  };
}

/**
 * Synchronizes the page-wide translation engine for all 12 Indian regional languages
 * so dynamic data (block water summaries, scheme cards, forecasts, and tables)
 * translates alongside the built-in native dictionary.
 */
function syncFullPageIndianLanguage(lang: Language) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  document.documentElement.lang = lang;

  const setGoogTransCookie = (val: string) => {
    document.cookie = `googtrans=${val}; path=/; SameSite=Lax`;
    const host = window.location.hostname;
    if (host && host !== 'localhost') {
      document.cookie = `googtrans=${val}; domain=.${host}; path=/; SameSite=Lax`;
    }
  };

  const clearGoogTransCookie = () => {
    document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; SameSite=Lax';
    const host = window.location.hostname;
    if (host && host !== 'localhost') {
      document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; domain=.${host}; path=/; SameSite=Lax`;
    }
  };

  if (lang === 'en') {
    clearGoogTransCookie();
    const selectEl = document.querySelector<HTMLSelectElement>('.goog-te-combo');
    if (selectEl && selectEl.value && selectEl.value !== 'en') {
      selectEl.value = 'en';
      selectEl.dispatchEvent(new Event('change'));
    }
    return;
  }

  // Trigger full-page translation for regional Indian languages (and dynamic content in Hindi)
  setGoogTransCookie(`/en/${lang}`);

  const triggerCombo = () => {
    const selectEl = document.querySelector<HTMLSelectElement>('.goog-te-combo');
    if (selectEl) {
      if (selectEl.value !== lang) {
        selectEl.value = lang;
        selectEl.dispatchEvent(new Event('change'));
      }
      return true;
    }
    return false;
  };

  if (triggerCombo()) return;

  // Load lightweight Google Translate Element script on demand if not yet loaded
  const w = window as unknown as Record<string, any>;
  if (!document.getElementById('amrut-google-translate-script')) {
    w.googleTranslateElementInit = () => {
      try {
        if (w.google?.translate?.TranslateElement) {
          new w.google.translate.TranslateElement(
            {
              pageLanguage: 'en',
              includedLanguages: 'en,hi,kn,te,ta,pa,bn,mr,gu,ml,or,as,ur',
              autoDisplay: false,
            },
            'amrut_google_translate_element'
          );
          setTimeout(triggerCombo, 250);
        }
      } catch {
        // Ignore offline/network blocks gracefully; built-in native dictionary still works
      }
    };

    const script = document.createElement('script');
    script.id = 'amrut-google-translate-script';
    script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
    script.async = true;
    document.body.appendChild(script);
  } else {
    setTimeout(triggerCombo, 200);
  }
}

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Default to English ('en') so English users do not experience a flash on load
  const [language, setLanguageState] = useState<Language>('en');

  useEffect(() => {
    applyDomTranslationSafetyPatch();
    try {
      const saved = localStorage.getItem(STORAGE_KEY_LANG);
      if (isValidIndianLanguage(saved)) {
        setLanguageState(saved);
        if (saved !== 'en') {
          syncFullPageIndianLanguage(saved);
        }
      }
    } catch {
      // Ignore localStorage errors
    }
  }, []);

  const setLanguage = (lang: Language) => {
    const wasNonEn = language !== 'en' && language !== 'hi';
    setLanguageState(lang);
    try {
      localStorage.setItem(STORAGE_KEY_LANG, lang);
    } catch {
      // Ignore localStorage write errors
    }
    syncFullPageIndianLanguage(lang);
    // If switching back to English from a regional full-page DOM translation, reload cleanly if Google Translate mutated DOM
    if (lang === 'en' && wasNonEn && typeof document !== 'undefined' && document.documentElement.classList.contains('translated-ltr')) {
      window.location.reload();
    }
  };

  const t = (key: string, fallback?: string): string => {
    if (language === 'en' || language === 'hi') {
      const dict = translations[language];
      if (dict && dict[key]) {
        return dict[key];
      }
      warnMissingKey(key, language);
    } else {
      const regionalDict = INDIAN_LANGUAGE_TRANSLATIONS[language];
      if (regionalDict && regionalDict[key]) {
        return regionalDict[key];
      }
    }

    const enDict = translations['en'];
    if (enDict && enDict[key]) {
      return enDict[key];
    }
    return fallback || key;
  };

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        supportedLanguages: SUPPORTED_INDIAN_LANGUAGES,
        t,
      }}
    >
      {children}
      {/* Hidden mount node for full-page Indian language translation sync */}
      <div id="amrut_google_translate_element" className="hidden" aria-hidden="true" />
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextType {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
