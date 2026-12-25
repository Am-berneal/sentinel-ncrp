import type { ReactNode } from "react";
import { TopBar } from "./TopBar";
import { useLocale } from "../i18n/LocaleContext";

export function Layout({ children }: { children: ReactNode }) {
  const { t } = useLocale();
  return (
    <div className="min-h-screen flex flex-col bg-background text-on-background">
      <TopBar />
      <main className="flex-1 flex flex-col px-page-margin py-gutter-xl gap-gutter-xl max-w-screen-2xl w-full mx-auto">
        {children}
      </main>
      <footer className="w-full px-page-margin py-gutter-md border-t border-outline-variant bg-surface">
        <div className="max-w-screen-2xl mx-auto flex flex-wrap items-center justify-between gap-gutter-sm">
          <p className="font-body text-body-sm text-on-surface-variant">{t.footerDisclaimer}</p>
          <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
            {t.footerVersion}
          </span>
        </div>
      </footer>
    </div>
  );
}
