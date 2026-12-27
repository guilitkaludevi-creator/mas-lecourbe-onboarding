import { useEffect, useState } from "react";
import { AlertTriangle, Calendar, Check, Clock, Laptop, MapPin, PlusCircle, ShieldAlert } from "lucide-react";
import { GlassSheet } from "./GlassSheet";
import { RoleIcon } from "./RoleIcon";
import { ProgressRing } from "./ProgressRing";
import type { ChecklistPhase, JobRoleGuide } from "../types/models";

interface RoleDetailSheetProps {
  role: JobRoleGuide | null;
  checkedItems: string[];
  onToggleCheck: (itemId: string) => void;
  onCreateArrivalForRole: (roleId: string) => void;
  onClose: () => void;
}

const PHASES: ChecklistPhase[] = ["Avant J1", "Jour J", "Semaine 1", "Mois 1"];

export function RoleDetailSheet({
  role,
  checkedItems,
  onToggleCheck,
  onCreateArrivalForRole,
  onClose,
}: RoleDetailSheetProps) {
  const [innerTab, setInnerTab] = useState<"checklist" | "outils" | "reunions">("checklist");

  useEffect(() => {
    setInnerTab("checklist");
  }, [role?.id]);

  if (!role) return null;

  const doneCount = role.checklist.filter((c) => checkedItems.includes(c.id)).length;
  const pct = role.checklist.length ? Math.round((doneCount / role.checklist.length) * 100) : 0;

  return (
    <GlassSheet
      open={Boolean(role)}
      onClose={onClose}
      title={role.title}
      eyebrow={role.family}
      wide
      headerExtra={
        <div className="row-wrap mt-1">
          <span
            className="badge"
            style={{
              background: `${role.colorAccent}20`,
              color: role.colorAccent,
              border: `1px solid ${role.colorAccent}35`,
            }}
          >
            <RoleIcon name={role.iconName} size={13} />
            {role.shortLabel}
          </span>
          <span className="badge badge-soft">
            {doneCount} / {role.checklist.length} étapes validées
          </span>
        </div>
      }
    >
      <div className="stack">
        {/* Top summary card */}
        <div className="glass-panel" style={{ padding: 16 }}>
          <div className="row" style={{ gap: 16, alignItems: "center", flexWrap: "wrap" }}>
            <ProgressRing value={pct} size={74} strokeWidth={7} color={role.colorAccent} />
            <div style={{ flex: "1 1 200px", minWidth: 0 }}>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.48, color: "var(--text-secondary)" }}>
                {role.summary}
              </p>
              <div className="row-wrap mt-2">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => onCreateArrivalForRole(role.id)}
                >
                  <PlusCircle size={15} />
                  Créer un suivi d'arrivée
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Segmented Control */}
        <div className="segmented" role="tablist" aria-label="Sections de la fiche métier">
          <button
            type="button"
            role="tab"
            aria-selected={innerTab === "checklist"}
            className={innerTab === "checklist" ? "is-active" : ""}
            onClick={() => setInnerTab("checklist")}
          >
            Checklist
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={innerTab === "outils"}
            className={innerTab === "outils" ? "is-active" : ""}
            onClick={() => setInnerTab("outils")}
          >
            Outils
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={innerTab === "reunions"}
            className={innerTab === "reunions" ? "is-active" : ""}
            onClick={() => setInnerTab("reunions")}
          >
            Repères
          </button>
        </div>

        {innerTab === "checklist" && (
          <div className="stack">
            {PHASES.map((phase) => {
              const items = role.checklist.filter((c) => c.phase === phase);
              if (!items.length) return null;
              return (
                <div key={phase} className="stack-sm">
                  <span className="eyebrow">{phase}</span>
                  {items.map((item) => {
                    const checked = checkedItems.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={`checklist-item pressable ${checked ? "is-checked" : ""}`}
                        onClick={() => onToggleCheck(item.id)}
                      >
                        <span className="check-circle" aria-hidden="true">
                          {checked && <Check size={13} strokeWidth={3} />}
                        </span>
                        <span className="check-text" style={{ fontSize: 14.5, lineHeight: 1.4 }}>
                          {item.label}
                          {item.detail && (
                            <span className="muted small" style={{ display: "block", marginTop: 2 }}>
                              {item.detail}
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        )}

        {innerTab === "outils" && (
          <div className="stack">
            <div className="glass-panel" style={{ padding: 16 }}>
              <div className="row" style={{ gap: 8, marginBottom: 8 }}>
                <MapPin size={17} style={{ color: role.colorAccent }} />
                <strong>Localisation & vestiaires</strong>
              </div>
              <p style={{ margin: 0, fontSize: 14.5, color: "var(--text-secondary)" }}>
                {role.location}
              </p>
              <p className="muted small mt-1" style={{ marginBottom: 0 }}>
                Rattachement : {role.reportingTo}
              </p>
            </div>

            <div className="glass-panel" style={{ padding: 16 }}>
              <div className="row" style={{ gap: 8, marginBottom: 8 }}>
                <Clock size={17} style={{ color: role.colorAccent }} />
                <strong>Horaires & pauses</strong>
              </div>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 14.5, color: "var(--text-secondary)" }}>
                {role.scheduleAndBreaks.map((line) => (
                  <li key={line} style={{ marginBottom: 5 }}>
                    {line}
                  </li>
                ))}
              </ul>
            </div>

            <div className="glass-panel" style={{ padding: 16 }}>
              <div className="row" style={{ gap: 8, marginBottom: 10 }}>
                <Laptop size={17} style={{ color: role.colorAccent }} />
                <strong>Logiciels & outils du poste</strong>
              </div>
              <div className="row-wrap">
                {role.keyTools.map((tool) => (
                  <span key={tool} className="badge badge-soft">
                    {tool}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {innerTab === "reunions" && (
          <div className="stack">
            <div className="glass-panel" style={{ padding: 16 }}>
              <div className="row" style={{ gap: 8, marginBottom: 8 }}>
                <Calendar size={17} style={{ color: role.colorAccent }} />
                <strong>Réunions & temps d'équipe</strong>
              </div>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 14.5, color: "var(--text-secondary)" }}>
                {role.keyMeetings.map((m) => (
                  <li key={m} style={{ marginBottom: 5 }}>
                    {m}
                  </li>
                ))}
              </ul>
            </div>

            <div className="glass-panel" style={{ padding: 16 }}>
              <div className="row" style={{ gap: 8, marginBottom: 8 }}>
                <ShieldAlert size={17} style={{ color: role.colorAccent }} />
                <strong>Essentiels prise de poste</strong>
              </div>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 14.5, color: "var(--text-secondary)" }}>
                {role.essentials.map((e) => (
                  <li key={e} style={{ marginBottom: 6 }}>
                    {e}
                  </li>
                ))}
              </ul>
            </div>

            {role.watchouts.length > 0 && (
              <div className="banner">
                <div className="stack-sm" style={{ width: "100%" }}>
                  <div className="row" style={{ gap: 8 }}>
                    <AlertTriangle size={17} />
                    <strong>Points de vigilance</strong>
                  </div>
                  <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13.5 }}>
                    {role.watchouts.map((w) => (
                      <li key={w} style={{ marginBottom: 4 }}>
                        {w}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </GlassSheet>
  );
}
