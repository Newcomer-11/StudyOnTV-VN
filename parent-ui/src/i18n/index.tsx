import { Fragment, createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import en from './locales/en.json';
import vi from './locales/vi.json';
import {
  LANGUAGE_OPTIONS,
  SYSTEM_LANGUAGE,
  formatMessage,
  normalizeLanguageSetting,
  resolveLocaleCode,
  type LanguageSetting,
  type LocaleCode,
} from './locale-meta';

export type MessageKey = keyof typeof en;
export type MessageParams = Record<string, string | number | null | undefined>;
type Dictionary = Record<string, string>;

const STORAGE_KEY = 'sotv_ui_language';
const cache: Record<LocaleCode, Dictionary> = {
  en,
  vi,
};

function readStoredSetting(): LanguageSetting {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? normalizeLanguageSetting(raw) : 'vi';
  } catch {
    return 'vi';
  }
}

function persistSetting(value: LanguageSetting) {
  try {
    window.localStorage.setItem(STORAGE_KEY, value);
  } catch {
    // Ignore storage errors in restricted or private browsing contexts
  }
}

let activeCode: LocaleCode = resolveLocaleCode(readStoredSetting());
const listeners = new Set<() => void>();

function notifyListeners() {
  for (const fn of listeners) fn();
}

export function setActiveLocale(code: LocaleCode) {
  activeCode = code;
  if (typeof document !== 'undefined') document.documentElement.lang = code;
  notifyListeners();
}

export function getActiveLocale(): LocaleCode {
  return activeCode;
}

export function t(key: MessageKey | string, params?: MessageParams): string {
  const dict = cache[activeCode];
  const raw =
    dict && Object.prototype.hasOwnProperty.call(dict, key)
      ? dict[key]
      : (vi[key as MessageKey] ?? en[key as MessageKey] ?? key);
  return formatMessage(raw, params);
}

interface I18nContextValue {
  setting: LanguageSetting;
  locale: LocaleCode;
  setLanguage: (next: LanguageSetting) => void;
  syncFromDevice: (deviceLang?: string | null) => void;
  t: (key: MessageKey | string, params?: MessageParams) => string;
}

const I18nContext = createContext<I18nContextValue>({
  setting: SYSTEM_LANGUAGE,
  locale: activeCode,
  setLanguage: () => {},
  syncFromDevice: () => {},
  t,
});

export function I18nProvider({ children }: { children: ReactNode }) {
  const [setting, setSettingState] = useState<LanguageSetting>(() => readStoredSetting());
  const [tick, setTick] = useState(0);
  const locale = resolveLocaleCode(setting);

  useEffect(() => {
    const onTick = () => setTick((n) => n + 1);
    listeners.add(onTick);
    return () => { listeners.delete(onTick); };
  }, []);

  useEffect(() => {
    setActiveLocale(locale);
  }, [locale]);

  const setLanguage = useCallback((next: LanguageSetting) => {
    const clean = normalizeLanguageSetting(next);
    persistSetting(clean);
    setSettingState(clean);
  }, []);

  const syncFromDevice = useCallback((deviceLang?: string | null) => {
    if (!deviceLang) return;
    const clean = normalizeLanguageSetting(deviceLang);
    persistSetting(clean);
    setSettingState((prev) => (prev === clean ? prev : clean));
  }, []);

  const value = useMemo<I18nContextValue>(
    () => ({ setting, locale, setLanguage, syncFromDevice, t }),
    [setting, locale, tick, setLanguage, syncFromDevice],
  );

  return (
    <I18nContext.Provider value={value}>
      <Fragment key={`${locale}:${tick}`}>{children}</Fragment>
    </I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}

export function useT() {
  return useContext(I18nContext).t;
}

export { LANGUAGE_OPTIONS, SYSTEM_LANGUAGE, normalizeLanguageSetting, resolveLocaleCode };
export type { LanguageSetting, LocaleCode };
