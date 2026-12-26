// Sticky top navigation bar shown on every logged-in page (via Layout).
// Uses the "-light" logo variant (white wordmark) because this bar's own
// background is dark navy (`bg-primary`) -- the original navy-on-navy logo
// was nearly invisible here before that fix (see DECISIONS.md).
import { motion } from "framer-motion";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useLocale } from "../i18n/LocaleContext";
import { useSession } from "../lib/session";
import logo from "../assets/sentinel-ncrp-logo-light.webp";

const NAV_ITEMS: { to: string; labelKey: "nav_dashboard" | "nav_search" | "nav_fraudRing" | "nav_jurisdiction" | "nav_systemHealth" | "nav_reports" | "nav_audit" | "nav_admin" | "nav_about"; icon: string }[] = [
  { to: "/dashboard", labelKey: "nav_dashboard", icon: "dashboard" },
  { to: "/search", labelKey: "nav_search", icon: "search" },
  { to: "/fraud-ring", labelKey: "nav_fraudRing", icon: "hub" },
  { to: "/jurisdiction", labelKey: "nav_jurisdiction", icon: "map" },
  { to: "/system-health", labelKey: "nav_systemHealth", icon: "monitor_heart" },
  { to: "/reports", labelKey: "nav_reports", icon: "summarize" },
  { to: "/audit-log", labelKey: "nav_audit", icon: "fact_check" },
  { to: "/admin", labelKey: "nav_admin", icon: "admin_panel_settings" },
  { to: "/about", labelKey: "nav_about", icon: "info" },
];

export function TopBar() {
  const { locale, setLocale, t } = useLocale();
  const { officer, logout } = useSession();
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-30 bg-primary text-on-primary border-b border-primary-container">
      {/* Row 1: logo, language toggle, officer info, logout. Always one line. */}
      <div className="flex items-center justify-between px-page-margin py-gutter-sm gap-gutter-lg">
        <Link to="/dashboard" className="flex items-center gap-gutter-sm shrink-0">
          <img src={logo} alt="SENTINEL-NCRP" className="h-8 w-auto" />
        </Link>

        <div className="flex items-center gap-gutter-md shrink-0">
          <div
            role="group"
            aria-label="Language toggle"
            className="inline-flex items-center rounded border border-primary-container bg-primary-container p-gutter-xs gap-gutter-xs"
          >
            <button
              type="button"
              onClick={() => setLocale("en")}
              className={`px-gutter-sm py-gutter-xs rounded-sm font-label text-label-sm transition-colors duration-100 ${
                locale === "en" ? "bg-secondary text-on-secondary" : "text-on-primary-container hover:text-on-primary"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLocale("ta")}
              className={`px-gutter-sm py-gutter-xs rounded-sm font-label text-label-sm transition-colors duration-100 ${
                locale === "ta" ? "bg-secondary text-on-secondary" : "text-on-primary-container hover:text-on-primary"
              }`}
            >
              தமிழ்
            </button>
          </div>

          {officer && (
            <div className="hidden md:flex flex-col items-end leading-tight">
              <span className="text-label-sm font-label font-mono tabular-nums">{officer.id}</span>
              <span className="text-body-sm text-on-primary-container">
                {officer.role === "investigating_officer" ? t.login_role_io : t.login_role_nodal}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              logout();
              navigate("/");
            }}
            aria-label={t.nav_logout}
            className="p-gutter-xs rounded-full text-on-primary-container hover:text-on-primary transition-colors duration-100"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              logout
            </span>
          </button>
        </div>
      </div>

      {/*
        Row 2: the full nav item list, on its own full-width row.
        flex-wrap (not overflow-x-auto) so that on a narrower window every
        item wraps onto a second (or third) line instead of being pushed
        off-screen behind a horizontal scrollbar -- every item is always
        visible, nothing is ever hidden behind scrolling or a dropdown.
      */}
      <nav className="hidden md:flex flex-wrap items-center gap-x-gutter-xs gap-y-1 px-page-margin pb-gutter-sm">
        {NAV_ITEMS.map((item) => {
          const active = location.pathname.startsWith(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              className="relative px-gutter-sm py-gutter-xs rounded-sm text-label-sm font-label whitespace-nowrap flex items-center gap-1 text-on-primary-container hover:text-on-primary transition-colors duration-100"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                {item.icon}
              </span>
              {t[item.labelKey]}
              {active && (
                <motion.span
                  layoutId="nav-underline"
                  className="absolute left-2 right-2 -bottom-[1px] h-[2px] bg-secondary rounded-full"
                  transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
                />
              )}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
