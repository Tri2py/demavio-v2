"use client";

import { createContext, useContext, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { translator, type Locale, type Theme } from "@/server/translations";

const PreferencesContext = createContext<{
  locale: Locale;
  theme: Theme;
  setTheme: (theme: Theme) => void;
}>({
  locale: "ar",
  theme: "dark",
  setTheme: () => {},
});

export function PreferencesProvider({
  locale,
  theme,
  children,
}: {
  locale: Locale;
  theme: Theme;
  children: React.ReactNode;
}) {
  const [activeTheme, setActiveTheme] = useState<Theme>(theme);
  useEffect(() => {
    setActiveTheme(theme);
  }, [theme]);
  return (
    <PreferencesContext.Provider value={{ locale, theme: activeTheme, setTheme: setActiveTheme }}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function useTranslation() {
  return translator(useContext(PreferencesContext).locale);
}

export function useLocale() {
  return useContext(PreferencesContext).locale;
}

export function useTheme() {
  return useContext(PreferencesContext).theme;
}

export function PreferenceControls() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const { locale, theme, setTheme } = useContext(PreferencesContext);
  const t = translator(locale);
  function save(key: string, value: string) {
    document.cookie = `${key}=${value}; Path=/; Max-Age=31536000; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
  }
  return (
    <div className="preference-controls" aria-label={t("تفضيلات العرض")}>
      <button
        className="preference-button language-button"
        type="button"
        disabled={pending}
        lang={locale === "ar" ? "en" : "ar"}
        onClick={() => {
          save("demavio_locale", locale === "ar" ? "en" : "ar");
          startTransition(() => router.refresh());
        }}
        aria-label={
          locale === "ar" ? "Switch to English" : "التبديل إلى العربية"
        }
      >
        <svg
          viewBox="0 0 24 24"
          width="18"
          height="18"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9" />
          <ellipse cx="12" cy="12" rx="4" ry="9" />
          <path d="M3 12h18" />
        </svg>
        {locale === "ar" ? "English" : "العربية"}
      </button>
      <button
        className="preference-button theme-button"
        type="button"
        aria-label={t(
          theme === "dark" ? "تفعيل الوضع الفاتح" : "تفعيل الوضع الداكن",
        )}
        title={t(
          theme === "dark" ? "تفعيل الوضع الفاتح" : "تفعيل الوضع الداكن",
        )}
        onClick={() => {
          const next = theme === "dark" ? "light" : "dark";
          document.documentElement.dataset.theme = next;
          save("demavio_theme", next);
          setTheme(next);
        }}
      >
        <svg
          viewBox="0 0 24 24"
          width="20"
          height="20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          aria-hidden="true"
        >
          {theme === "dark" ? (
            <>
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
            </>
          ) : (
            <path d="M20.7 13A9 9 0 0 1 11 3.3 9 9 0 1 0 20.7 13Z" />
          )}
        </svg>
      </button>
    </div>
  );
}
