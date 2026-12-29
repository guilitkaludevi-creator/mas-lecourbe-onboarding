import { useEffect, useState, type ReactNode } from "react";
import {
  Briefcase,
  ClipboardCheck,
  Compass,
  FileText,
  Home,
  Moon,
  Pill,
  Search,
  Sparkles,
  Sun,
  User,
} from "lucide-react";
import type { NavTab, UserProfile } from "../types/models";

interface AppShellProps {
  activeTab: NavTab;
  allowedTabs: NavTab[];
  onSelectTab: (tab: NavTab) => void;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  onOpenSearch: () => void;
  isLiveSync: boolean;
  userProfile: UserProfile | null;
  children: ReactNode;
}

const SIDEBAR_ITEMS: Array<{ id: NavTab; label: string; icon: typeof Home }> = [
  { id: "accueil", label: "Accueil", icon: Home },
  { id: "parcours", label: "Mon parcours", icon: Sparkles },
  { id: "metiers", label: "Fiches métiers", icon: Briefcase },
  { id: "outils", label: "Outils & Plan 3D", icon: Compass },
  { id: "bdpm", label: "Médicaments (BDPM)", icon: Pill },
  { id: "documents", label: "Documents", icon: FileText },
  { id: "suivi", label: "Suivi arrivées", icon: ClipboardCheck },
  { id: "compte", label: "Mon compte", icon: User },
];

const STAFF_DOCK_ITEMS: Array<{ id: NavTab; short: string; icon: typeof Home }> = [
  { id: "accueil", short: "Accueil", icon: Home },
  { id: "parcours", short: "Parcours", icon: Sparkles },
  { id: "metiers", short: "Métiers", icon: Briefcase },
  { id: "outils", short: "Outils", icon: Compass },
  { id: "suivi", short: "Suivi", icon: ClipboardCheck },
];

const NEWCOMER_DOCK_ITEMS: Array<{ id: NavTab; short: string; icon: typeof Home }> = [
  { id: "accueil", short: "Accueil", icon: Home },
  { id: "parcours", short: "Parcours", icon: Sparkles },
  { id: "outils", short: "Outils", icon: Compass },
  { id: "documents", short: "Docs", icon: FileText },
  { id: "compte", short: "Compte", icon: User },
];

export function AppShell({
  activeTab,
  allowedTabs,
  onSelectTab,
  theme,
  onToggleTheme,
  onOpenSearch,
  isLiveSync,
  userProfile,
  children,
}: AppShellProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const initials = userProfile?.displayName
    ? userProfile.displayName
        .split(/\s+/)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase() || "")
        .join("")
    : "M";

  const visibleSidebarItems = SIDEBAR_ITEMS.filter((item) => allowedTabs.includes(item.id));
  const dockItems = (
    allowedTabs.includes("suivi") ? STAFF_DOCK_ITEMS : NEWCOMER_DOCK_ITEMS
  ).filter((item) => allowedTabs.includes(item.id));

  return (
    <>
      <div className="ambient-bg" aria-hidden="true" />
      <div className="app-shell">
        <aside className="sidebar" aria-label="Navigation principale">
          <div className="brand">
            <div className="brand-mark">
              <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" />
            </div>
            <div className="brand-text">
              <strong>MAS Accueil</strong>
              <small>Centre Lecourbe</small>
            </div>
          </div>

          <nav className="nav-list">
            {visibleSidebarItems.map((item) => {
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
                  <Icon size={19} strokeWidth={active ? 2.3 : 1.9} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="sidebar-footer">
            <strong>{isLiveSync ? "Sync temps réel" : "Mode aperçu"}</strong>
            <span>{isLiveSync ? "Firestore (Paris)" : "Local (non connecté)"}</span>
          </div>
        </aside>

        <div className="main-col">
          <header className={`topbar ${scrolled ? "is-scrolled" : ""}`}>
            <div className="topbar-inner">
              <div className="mobile-brand">
                <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" />
                <span>MAS Accueil</span>
              </div>

              <button
                type="button"
                className="topbar-search-desktop pressable"
                onClick={onOpenSearch}
                aria-label="Rechercher dans la boîte à outils"
              >
                <Search size={16} />
                <span>Rechercher métier, salle, doc…</span>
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
                  className={`avatar-btn pressable ${activeTab === "compte" ? "is-active" : ""}`}
                  onClick={() => onSelectTab("compte")}
                  aria-label="Ouvrir mon compte"
                  aria-current={activeTab === "compte" ? "page" : undefined}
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

        <nav
          className="bottom-dock"
          aria-label="Navigation mobile"
          style={{ gridTemplateColumns: `repeat(${Math.max(1, dockItems.length)}, 1fr)` }}
        >
          {dockItems.map((item) => {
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
