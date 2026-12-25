import type { ReactNode } from "react";
import { motion } from "motion/react";
import {
  Briefcase,
  ClipboardCheck,
  Compass,
  Home,
  Moon,
  Search,
  Sun,
  User,
} from "lucide-react";
import type { NavTab, UserProfile } from "../types/models";

interface AppShellProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  onOpenSearch: () => void;
  isLiveSync: boolean;
  userProfile: UserProfile | null;
  children: ReactNode;
}

const NAV_ITEMS: Array<{ id: NavTab; label: string; short: string; icon: typeof Home }> = [
  { id: "accueil", label: "Accueil", short: "Accueil", icon: Home },
  { id: "metiers", label: "Fiches métiers", short: "Métiers", icon: Briefcase },
  { id: "outils", label: "Boîte à outils", short: "Outils", icon: Compass },
  { id: "suivi", label: "Suivi d'arrivée", short: "Suivi", icon: ClipboardCheck },
  { id: "compte", label: "Mon compte", short: "Compte", icon: User },
];

export function AppShell({
  activeTab,
  onSelectTab,
  theme,
  onToggleTheme,
  onOpenSearch,
  isLiveSync,
  userProfile,
  children,
}: AppShellProps) {
  const initials = userProfile?.displayName
    ? userProfile.displayName
        .split(/\s+/)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase() || "")
        .join("")
    : "M";

  return (
    <>
      <div className="ambient-bg" aria-hidden="true" />
      <div className="app-shell">
        <aside className="sidebar" aria-label="Navigation principale">
          <div className="brand">
            <div className="brand-mark">
              <img src="/icon.svg" alt="" />
            </div>
            <div className="brand-text">
              <strong>MAS Accueil</strong>
              <small>Centre Lecourbe · Pôle Adulte</small>
            </div>
          </div>

          <nav className="nav-list">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-item ${active ? "is-active" : ""}`}
                  onClick={() => onSelectTab(item.id)}
                  aria-current={active ? "page" : undefined}
                >
                  {active && (
                    <motion.span
                      layoutId="sidebar-active-pill"
                      className="nav-item-pill"
                      aria-hidden="true"
                      transition={{ type: "spring", stiffness: 320, damping: 32 }}
                    />
                  )}
                  <Icon size={19} strokeWidth={active ? 2.3 : 1.9} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="sidebar-footer">
            <strong>{isLiveSync ? "Synchronisation temps réel" : "Mode aperçu local"}</strong>
            <span>
              {isLiveSync
                ? "Connecté à Firestore (Europe)"
                : "Connectez-vous pour sauvegarder & partager"}
            </span>
          </div>
        </aside>

        <div className="main-col">
          <header className="topbar">
            <div className="topbar-inner">
              <div className="mobile-brand">
                <img src="/icon.svg" alt="" />
                <span>MAS Accueil</span>
              </div>

              <button
                type="button"
                className="topbar-search-desktop pressable"
                onClick={onOpenSearch}
                aria-label="Rechercher dans la boîte à outils"
              >
                <Search size={16} />
                <span>Rechercher un métier, une salle, un outil…</span>
                <kbd>Ctrl K</kbd>
              </button>

              <div className="topbar-actions">
                <span
                  className="sync-pill"
                  title={isLiveSync ? "Synchronisé avec Firestore" : "Mode démo local"}
                >
                  <span className={`sync-dot ${isLiveSync ? "is-live" : ""}`} />
                  <span className="sync-label">{isLiveSync ? "En direct" : "Aperçu"}</span>
                </span>

                <button
                  type="button"
                  className="icon-btn"
                  onClick={onOpenSearch}
                  aria-label="Rechercher"
                >
                  <Search size={18} />
                </button>

                <button
                  type="button"
                  className="icon-btn"
                  onClick={onToggleTheme}
                  aria-label={theme === "dark" ? "Passer en mode clair" : "Passer en mode sombre"}
                >
                  {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
                </button>

                <button
                  type="button"
                  className="avatar-btn pressable"
                  onClick={() => onSelectTab("compte")}
                  aria-label="Ouvrir mon compte"
                >
                  {userProfile?.photoURL ? (
                    <img src={userProfile.photoURL} alt={userProfile.displayName} />
                  ) : (
                    initials
                  )}
                </button>
              </div>
            </div>
          </header>

          <main className="page-container">{children}</main>
        </div>

        <nav className="bottom-dock" aria-label="Navigation mobile">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`tab-btn ${active ? "is-active" : ""}`}
                onClick={() => onSelectTab(item.id)}
                aria-current={active ? "page" : undefined}
              >
                {active && (
                  <motion.span
                    layoutId="dock-active-pill"
                    className="tab-btn-pill"
                    aria-hidden="true"
                    transition={{ type: "spring", stiffness: 320, damping: 32 }}
                  />
                )}
                <Icon size={20} strokeWidth={active ? 2.3 : 1.8} />
                <span>{item.short}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </>
  );
}
