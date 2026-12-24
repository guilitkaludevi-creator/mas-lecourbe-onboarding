import { useState, type FormEvent } from "react";
import { Database, LogOut, Shield, Smartphone, UserPlus, Users } from "lucide-react";
import { JOB_ROLES } from "../data/roles";
import { STAKEHOLDERS } from "../data/onboardingTemplates";
import {
  registerWithEmail,
  signInWithEmail,
  signInWithGoogle,
  signOutUser,
} from "../services/authService";
import type { AccessRole, StakeholderKey, UserProfile } from "../types/models";

interface AccountPageProps {
  userProfile: UserProfile | null;
  allUsers: UserProfile[];
  selectedRoleId: string;
  onSelectRoleId: (id: string) => void;
  onUpdateUserRole: (uid: string, accessRole: AccessRole, dept: StakeholderKey | "") => Promise<void>;
  onSeedContacts: () => Promise<void>;
  onSeedDemoCases: () => Promise<void>;
  showToast: (msg: string) => void;
}

const ACCESS_LABELS: Record<AccessRole, string> = {
  nouvel_arrivant: "Nouvel arrivant",
  intervenant: "Intervenant (RH/DSI/Log…)",
  cadre: "Cadre recruteur",
  admin: "Administrateur",
};

export function AccountPage({
  userProfile,
  allUsers,
  selectedRoleId,
  onSelectRoleId,
  onUpdateUserRole,
  onSeedContacts,
  onSeedDemoCases,
  showToast,
}: AccountPageProps) {
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [busy, setBusy] = useState(false);

  const handleEmailAuth = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (authMode === "signin") {
        await signInWithEmail(email, password);
        showToast("Connexion réussie.");
      } else {
        await registerWithEmail(email, password, displayName);
        showToast("Compte créé avec succès.");
      }
      setPassword("");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erreur d'authentification.";
      showToast(msg);
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setBusy(true);
    try {
      await signInWithGoogle();
      showToast("Connecté avec Google.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Connexion Google annulée.";
      showToast(msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="stack" style={{ gap: 20 }}>
      <div>
        <span className="eyebrow">Authentification & Paramètres</span>
        <h1 className="page-title">Mon compte</h1>
        <p className="page-subtitle">
          Connectez-vous pour sauvegarder votre checklist sur tous vos appareils et collaborer en
          temps réel sur le suivi des arrivées.
        </p>
      </div>

      {!userProfile ? (
        <div className="glass-strong" style={{ padding: 22, maxWidth: 520 }}>
          <div className="segmented" style={{ marginBottom: 16 }}>
            <button
              type="button"
              className={authMode === "signin" ? "is-active" : ""}
              onClick={() => setAuthMode("signin")}
            >
              Se connecter
            </button>
            <button
              type="button"
              className={authMode === "signup" ? "is-active" : ""}
              onClick={() => setAuthMode("signup")}
            >
              Créer un compte
            </button>
          </div>

          <button
            type="button"
            className="btn btn-glass"
            style={{ width: "100%", marginBottom: 14 }}
            onClick={() => void handleGoogle()}
            disabled={busy}
          >
            Continuer avec Google
          </button>

          <form className="stack-sm" onSubmit={handleEmailAuth}>
            {authMode === "signup" && (
              <div className="field">
                <label htmlFor="acc-name">Nom complet</label>
                <input
                  id="acc-name"
                  className="input"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Prénom Nom"
                  required
                />
              </div>
            )}
            <div className="field">
              <label htmlFor="acc-email">Email</label>
              <input
                id="acc-email"
                type="email"
                className="input"
                autoCapitalize="none"
                autoCorrect="off"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="p.nom@fondation-sjd.fr"
                required
              />
            </div>
            <div className="field">
              <label htmlFor="acc-pw">Mot de passe</label>
              <input
                id="acc-pw"
                type="password"
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 caractères"
                required
                minLength={6}
              />
            </div>
            <button type="submit" className="btn btn-primary mt-2" disabled={busy}>
              <UserPlus size={16} />
              {busy ? "Patientez…" : authMode === "signin" ? "Se connecter" : "Créer mon compte"}
            </button>
          </form>
        </div>
      ) : (
        <div className="glass-strong" style={{ padding: 22 }}>
          <div className="row-between" style={{ flexWrap: "wrap", gap: 12 }}>
            <div>
              <strong style={{ fontSize: 20, display: "block" }}>{userProfile.displayName}</strong>
              <span className="muted small">{userProfile.email}</span>
              <div className="row-wrap mt-2">
                <span className="badge badge-soft">
                  <Shield size={12} /> {ACCESS_LABELS[userProfile.accessRole]}
                </span>
                {userProfile.intervenantDepartment && (
                  <span className="badge badge-soft">Service : {userProfile.intervenantDepartment}</span>
                )}
              </div>
            </div>
            <button
              type="button"
              className="btn btn-glass btn-sm"
              onClick={() => void signOutUser().then(() => showToast("Déconnecté."))}
            >
              <LogOut size={16} />
              Se déconnecter
            </button>
          </div>

          <div className="field mt-3" style={{ maxWidth: 420 }}>
            <label htmlFor="acc-job">Mon poste par défaut dans la boîte à outils</label>
            <select
              id="acc-job"
              className="select"
              value={selectedRoleId}
              onChange={(e) => onSelectRoleId(e.target.value)}
            >
              {JOB_ROLES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Admin Console */}
      {userProfile?.accessRole === "admin" && (
        <section className="stack">
          <div className="glass-panel" style={{ padding: 20 }}>
            <div className="row" style={{ gap: 8, marginBottom: 10 }}>
              <Database size={18} style={{ color: "var(--accent)" }} />
              <strong style={{ fontSize: 16 }}>Initialisation Firestore (Administration)</strong>
            </div>
            <p className="muted small" style={{ marginTop: 0 }}>
              Initialisez l'annuaire interne (structures de fonctions) ou 3 dossiers d'arrivée
              d'exemple si vos collections sont encore vides.
            </p>
            <div className="row-wrap">
              <button
                type="button"
                className="btn btn-glass btn-sm"
                onClick={() => void onSeedContacts()}
              >
                Initialiser l'annuaire MAS
              </button>
              <button
                type="button"
                className="btn btn-glass btn-sm"
                onClick={() => void onSeedDemoCases()}
              >
                Charger 3 arrivées d'exemple
              </button>
            </div>
          </div>

          <div className="glass-panel" style={{ padding: 20 }}>
            <div className="row" style={{ gap: 8, marginBottom: 12 }}>
              <Users size={18} style={{ color: "var(--accent)" }} />
              <strong style={{ fontSize: 16 }}>Gestion des droits d'accès ({allUsers.length})</strong>
            </div>
            <div className="stack-sm">
              {allUsers.map((u) => (
                <div
                  key={u.uid}
                  style={{
                    padding: 12,
                    borderRadius: 14,
                    background: "var(--glass-chip)",
                    border: "1px solid var(--glass-border-subtle)",
                    display: "grid",
                    gap: 10,
                  }}
                >
                  <div className="row-between" style={{ flexWrap: "wrap" }}>
                    <div>
                      <strong style={{ fontSize: 14.5 }}>{u.displayName}</strong>
                      <span className="muted small" style={{ display: "block" }}>
                        {u.email}
                      </span>
                    </div>
                    <div className="row-wrap">
                      <select
                        className="select"
                        style={{ width: "auto", padding: "7px 10px", fontSize: 13.5 }}
                        value={u.accessRole}
                        onChange={(e) =>
                          void onUpdateUserRole(
                            u.uid,
                            e.target.value as AccessRole,
                            e.target.value === "intervenant" ? u.intervenantDepartment || "RH" : ""
                          )
                        }
                      >
                        {(Object.keys(ACCESS_LABELS) as AccessRole[]).map((role) => (
                          <option key={role} value={role}>
                            {ACCESS_LABELS[role]}
                          </option>
                        ))}
                      </select>

                      {u.accessRole === "intervenant" && (
                        <select
                          className="select"
                          style={{ width: "auto", padding: "7px 10px", fontSize: 13.5 }}
                          value={u.intervenantDepartment || "RH"}
                          onChange={(e) =>
                            void onUpdateUserRole(
                              u.uid,
                              "intervenant",
                              e.target.value as StakeholderKey
                            )
                          }
                        >
                          {STAKEHOLDERS.map((s) => (
                            <option key={s.key} value={s.key}>
                              {s.shortLabel}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* PWA install tip */}
      <div className="glass-panel" style={{ padding: 20 }}>
        <div className="row" style={{ gap: 8, marginBottom: 8 }}>
          <Smartphone size={18} style={{ color: "var(--accent-teal)" }} />
          <strong style={{ fontSize: 16 }}>Installer sur téléphone (iOS & Android)</strong>
        </div>
        <div className="stack-sm muted small">
          <span>
            <strong>iPhone (Safari) :</strong> appuyez sur le bouton Partager puis « Sur l'écran
            d'accueil ».
          </span>
          <span>
            <strong>Android (Chrome) :</strong> ouvrez le menu ⋮ puis « Installer l'application » ou
            « Ajouter à l'écran d'accueil ».
          </span>
        </div>
      </div>
    </div>
  );
}
