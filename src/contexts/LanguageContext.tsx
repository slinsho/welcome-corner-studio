import { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import translations, { 
  Language, TranslationKey, languageNames, africanCountries, CountryConfig 
} from '@/lib/i18n/translations';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  country: string;
  setCountry: (code: string) => void;
  t: (key: TranslationKey) => string;
  availableLanguages: { code: Language; name: string }[];
  countries: CountryConfig[];
}

const LanguageContext = createContext<LanguageContextType | null>(null);

export const useLanguage = () => {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
};

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [country, setCountryState] = useState<string>(() => 
    localStorage.getItem('xenco-country') || 'LR'
  );
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem('xenco-lang');
    if (saved && (saved === 'en' || saved === 'fr' || saved === 'sw' || saved === 'kol')) return saved;
    const c = africanCountries.find(c => c.code === (localStorage.getItem('xenco-country') || 'LR'));
    return c?.defaultLanguage || 'en';
  });

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('xenco-lang', lang);
  }, []);

  const setCountry = useCallback((code: string) => {
    setCountryState(code);
    localStorage.setItem('xenco-country', code);
    const c = africanCountries.find(c => c.code === code);
    if (c && !c.languages.includes(language)) {
      setLanguage(c.defaultLanguage);
    }
  }, [language, setLanguage]);

  const t = useCallback((key: TranslationKey): string => {
    return translations[language]?.[key] || translations.en[key] || key;
  }, [language]);

  const selectedCountry = africanCountries.find(c => c.code === country);
  const availableLanguages = (selectedCountry?.languages || ['en']).map(code => ({
    code,
    name: languageNames[code],
  }));

  return (
    <LanguageContext.Provider value={{
      language, setLanguage, country, setCountry,
      t, availableLanguages, countries: africanCountries,
    }}>
      {children}
    </LanguageContext.Provider>
  );
};
