import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { dictionary, type Locale } from "./dictionary";

// Widen each locale's literal string/function types to a shared shape so
// `t` can hold either dictionary.en or dictionary.ta (the literal string
// values naturally differ by language, which otherwise makes TS see the
// two locales as incompatible types).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type DictFn = (...args: any[]) => string;
type Dictionary = { [K in keyof typeof dictionary.en]: typeof dictionary.en[K] extends DictFn ? DictFn : string };

interface LocaleContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: Dictionary;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>("en");

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      setLocale,
      t: dictionary[locale],
    }),
    [locale],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error("useLocale must be used inside LocaleProvider");
  return ctx;
}
