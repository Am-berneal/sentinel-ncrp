// First screen of the app: picks the officer's role (Investigating Officer
// or Reviewing/Nodal Officer) and a demo officer identity, then starts a
// local-only session (lib/session.tsx) -- there is no real authentication
// server here, by design (see the footer line below: "officer roster is
// local and does not connect to any live NCRP or I4C system"). The chosen
// `role` is what later gates server-side actions, e.g. only a
// "nodal_officer" may change risk-scoring weights (see api/main.py's
// `_require_role`).
import { useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useLocale } from "../i18n/LocaleContext";
import { useSession } from "../lib/session";
import { Button } from "../components/Button";
import { OFFICERS } from "../lib/scenario";
import logo from "../assets/sentinel-ncrp-logo-light.webp";

export function OfficerLogin() {
  const { locale, setLocale, t } = useLocale();
  const { login } = useSession();
  const navigate = useNavigate();
  const [role, setRole] = useState<"investigating_officer" | "nodal_officer">("investigating_officer");
  const [officerId, setOfficerId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    // Any non-empty officer ID is accepted -- the fixed demo officers in
    // OFFICERS (lib/scenario.ts) are just the default display name/id when
    // the field is left blank, not a real credential check.
    const officer = role === "investigating_officer" ? OFFICERS.io : OFFICERS.nodal;
    const id = officerId.trim() || officer.id;
    login({ id, name: officer.name, role });
    setFeedback(`Local demo session verified for ${id} (${officer.name}).`);
    setTimeout(() => navigate("/dashboard"), 500);
  }

  return (
    <div className="min-h-screen flex flex-col bg-deep-navy text-on-primary">
      <header className="w-full px-page-margin py-gutter-lg flex items-center justify-end">
        <div role="group" aria-label="Language toggle" className="inline-flex items-center rounded border border-primary-container bg-primary-container p-gutter-xs gap-gutter-xs">
          <button
            type="button"
            onClick={() => setLocale("en")}
            className={`px-gutter-sm py-gutter-xs rounded-sm font-label text-label-sm transition-colors duration-100 ${locale === "en" ? "bg-secondary text-on-secondary" : "text-on-primary-container hover:text-on-primary"}`}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => setLocale("ta")}
            className={`px-gutter-sm py-gutter-xs rounded-sm font-label text-label-sm transition-colors duration-100 ${locale === "ta" ? "bg-secondary text-on-secondary" : "text-on-primary-container hover:text-on-primary"}`}
          >
            தமிழ்
          </button>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-page-margin py-gutter-lg gap-gutter-xl">
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.2, 0, 0, 1] }}
          className="flex flex-col items-center text-center gap-gutter-xs"
        >
          <img src={logo} alt="SENTINEL-NCRP" className="h-16 w-auto mb-gutter-xs" />
          <p className="font-body text-body-sm text-primary-container">{t.orgSubtitle}</p>
        </motion.div>

        <motion.section
          initial={{ opacity: 0, y: 16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.32, delay: 0.08, ease: [0.2, 0, 0, 1] }}
          className="w-full max-w-md rounded-md bg-surface text-on-surface border border-outline-variant p-gutter-xl flex flex-col gap-gutter-lg"
        >
          <header className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-md">{t.login_heading}</h2>
            <p className="font-body text-body-sm text-on-surface-variant">{t.login_subtitle}</p>
          </header>

          <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-lg">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-on-surface-variant uppercase">{t.login_role_label}</span>
              <div role="tablist" className="grid grid-cols-2 gap-gutter-xs p-gutter-xs rounded bg-surface-container border border-outline-variant">
                {(["investigating_officer", "nodal_officer"] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    role="tab"
                    aria-selected={role === r}
                    onClick={() => setRole(r)}
                    className={`relative px-gutter-sm py-gutter-sm rounded-sm font-label text-label-sm text-center transition-colors duration-100 ${
                      role === r ? "text-on-secondary" : "text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    {role === r && (
                      <motion.span
                        layoutId="role-pill"
                        className="absolute inset-0 bg-secondary rounded-sm"
                        transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
                      />
                    )}
                    <span className="relative z-10">{r === "investigating_officer" ? t.login_role_io : t.login_role_nodal}</span>
                  </button>
                ))}
              </div>
              <p className="font-body text-body-sm text-on-surface-variant">
                {role === "investigating_officer" ? t.login_hint_io : t.login_hint_nodal}
              </p>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="officer-id" className="font-label text-label-lg">{t.login_officerId}</label>
              <input
                id="officer-id"
                value={officerId}
                onChange={(e) => setOfficerId(e.target.value)}
                placeholder="CCPS-CHN-04-118"
                className="w-full px-gutter-md py-gutter-sm rounded border border-outline-variant bg-surface font-mono text-mono-md placeholder:text-outline focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="officer-password" className="font-label text-label-lg">{t.login_password}</label>
              <div className="relative flex items-center">
                <input
                  id="officer-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-gutter-md pr-10 py-gutter-sm rounded border border-outline-variant bg-surface font-body text-body-md placeholder:text-outline focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label="Toggle password visibility"
                  className="absolute right-2 p-gutter-xs text-on-surface-variant hover:text-on-surface"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    {showPassword ? "visibility_off" : "visibility"}
                  </span>
                </button>
              </div>
            </div>

            <Button type="submit" icon="login" className="w-full">
              {t.login_submit}
            </Button>

            {feedback && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="p-gutter-sm rounded bg-confirmed-bg text-confirmed-text font-body text-body-sm"
              >
                {feedback}
              </motion.div>
            )}
          </form>

          <p className="font-body text-body-sm text-on-surface-variant text-center pt-gutter-sm border-t border-outline-variant">
            {t.login_demoNote}
          </p>
        </motion.section>
      </main>

      <footer className="w-full px-page-margin py-gutter-md border-t border-primary-container">
        <div className="max-w-screen-2xl mx-auto flex flex-wrap items-center justify-between gap-gutter-sm">
          <p className="font-body text-body-sm text-primary-container">{t.footerDisclaimer}</p>
          <span className="font-mono text-mono-sm text-primary-container tabular-nums">{t.footerVersion}</span>
        </div>
      </footer>
    </div>
  );
}
