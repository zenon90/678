import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const I18nContext = createContext({
  lang: 'ar',
  dir: 'rtl',
  t: (ar) => ar,
  setLang: () => {}
});

export function I18nProvider({ children }) {
  const [lang, setLang] = useState(() => {
    try {
      return localStorage.getItem('zenon_lang') === 'en' ? 'en' : 'ar';
    } catch {
      return 'ar';
    }
  });

  useEffect(() => {
    const dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
    try {
      localStorage.setItem('zenon_lang', lang);
    } catch {
      /* ignore */
    }
  }, [lang]);

  const t = useCallback((ar, en) => (lang === 'en' ? en || ar : ar), [lang]);
  const value = useMemo(() => ({ lang, dir: lang === 'ar' ? 'rtl' : 'ltr', t, setLang }), [lang, t]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}
