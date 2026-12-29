import { useMemo, useState } from "react";
import { Briefcase, Calendar, ClipboardCheck, FileText, Laptop, MapPin, Search, BookOpen } from "lucide-react";
import { GlassSheet } from "./GlassSheet";
import { JOB_ROLES } from "../data/roles";
import { FLOOR_PLANS, GLOSSARY, MEETINGS, SOFTWARE_GUIDES } from "../data/masKnowledge";
import type { MasDocument, NavTab, OnboardingCase } from "../types/models";

interface GlobalSearchSheetProps {
  open: boolean;
  onClose: () => void;
  cases: OnboardingCase[];
  documents: MasDocument[];
  canSeeAdminTabs: boolean;
  canSeeTracker: boolean;
  onOpenRole: (roleId: string) => void;
  onOpenCase: (caseId: string) => void;
  onOpenDoc: (doc: MasDocument) => void;
  onNavigate: (tab: NavTab) => void;
}

export function GlobalSearchSheet({
  open,
  onClose,
  cases,
  documents,
  canSeeAdminTabs,
  canSeeTracker,
  onOpenRole,
  onOpenCase,
  onOpenDoc,
  onNavigate,
}: GlobalSearchSheetProps) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();

  const results = useMemo(() => {
    const roles = canSeeAdminTabs
      ? JOB_ROLES.filter(
          (r) =>
            !q ||
            r.title.toLowerCase().includes(q) ||
            r.shortLabel.toLowerCase().includes(q) ||
            r.summary.toLowerCase().includes(q)
        ).slice(0, q ? 8 : 5)
      : [];

    const rooms = FLOOR_PLANS.flatMap((floor) =>
      floor.rooms.map((room) => ({ ...room, floorLabel: floor.shortLabel }))
    )
      .filter(
        (room) =>
          q &&
          (room.name.toLowerCase().includes(q) ||
            room.code.toLowerCase().includes(q) ||
            (room.note || "").toLowerCase().includes(q))
      )
      .slice(0, 8);

    const software = SOFTWARE_GUIDES.filter(
      (s) =>
        !q || s.name.toLowerCase().includes(q) || s.summary.toLowerCase().includes(q)
    ).slice(0, q ? 6 : 3);

    const meetings = MEETINGS.filter(
      (m) =>
        q &&
        (m.title.toLowerCase().includes(q) ||
          m.participants.toLowerCase().includes(q) ||
          m.location.toLowerCase().includes(q))
    ).slice(0, 5);

    const glossary = GLOSSARY.filter(
      (g) =>
        q &&
        (g.acronym.toLowerCase().includes(q) ||
          g.full.toLowerCase().includes(q) ||
          g.definition.toLowerCase().includes(q))
    ).slice(0, 5);

    const matchedCases = canSeeTracker
      ? cases
          .filter(
            (c) =>
              q &&
              (c.fullName.toLowerCase().includes(q) ||
                c.jobRoleTitle.toLowerCase().includes(q) ||
                c.unit.toLowerCase().includes(q))
          )
          .slice(0, 5)
      : [];

    const matchedDocs = documents
      .filter(
        (d) =>
          q &&
          (d.title.toLowerCase().includes(q) ||
            d.category.toLowerCase().includes(q) ||
            d.summary.toLowerCase().includes(q))
      )
      .slice(0, 5);

    return { roles, rooms, software, meetings, glossary, matchedCases, matchedDocs };
  }, [q, cases, documents, canSeeAdminTabs, canSeeTracker]);

  const hasAny =
    results.roles.length +
      results.rooms.length +
      results.software.length +
      results.meetings.length +
      results.glossary.length +
      results.matchedCases.length +
      results.matchedDocs.length >
    0;

  return (
    <GlassSheet open={open} onClose={onClose} title="Recherche rapide" eyebrow="MAS Accueil">
      <div className="stack">
        <div className="spotlight-input-wrap">
          <Search
            size={18}
            style={{
              position: "absolute",
              left: 15,
              top: "50%",
              transform: "translateY(-50%)",
              color: "var(--accent)",
              pointerEvents: "none",
            }}
          />
          <input
            type="search"
            className="input spotlight-search-input"
            placeholder={
              canSeeAdminTabs
                ? "Ex : IDE, infirmerie 155, NetVie, Ageval, FEI, ASR…"
                : "Ex : infirmerie 155, NetVie, Ageval, FEI, livret…"
            }
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
            enterKeyHint="search"
          />
        </div>

        {!hasAny && (
          <div className="muted" style={{ textAlign: "center", padding: "24px 0" }}>
            Aucun résultat pour « {query} ».
          </div>
        )}

        {results.roles.length > 0 && (
          <div className="stack-sm">
            <span className="eyebrow">Métiers ({results.roles.length})</span>
            {results.roles.map((r) => (
              <button
                key={r.id}
                type="button"
                className="checklist-item spotlight-result pressable"
                onClick={() => {
                  onOpenRole(r.id);
                  onClose();
                }}
              >
                <Briefcase size={18} style={{ color: r.colorAccent, marginTop: 2 }} />
                <div>
                  <strong style={{ display: "block", fontSize: 14.5 }}>{r.title}</strong>
                  <span className="muted small">{r.location}</span>
                </div>
              </button>
            ))}
          </div>
        )}

        {results.matchedDocs.length > 0 && (
          <div className="stack-sm">
            <span className="eyebrow">Documents utiles</span>
            {results.matchedDocs.map((d) => (
              <button
                key={d.id}
                type="button"
                className="checklist-item pressable"
                onClick={() => {
                  onOpenDoc(d);
                  onClose();
                }}
              >
                <FileText size={18} style={{ color: "#7c3aed", marginTop: 2 }} />
                <div>
                  <strong style={{ display: "block", fontSize: 14.5 }}>{d.title}</strong>
                  <span className="muted small">{d.category}</span>
                </div>
              </button>
            ))}
          </div>
        )}

        {results.matchedCases.length > 0 && (
          <div className="stack-sm">
            <span className="eyebrow">Suivis d'arrivée</span>
            {results.matchedCases.map((c) => (
              <button
                key={c.id}
                type="button"
                className="checklist-item spotlight-result pressable"
                onClick={() => {
                  onOpenCase(c.id);
                  onClose();
                }}
              >
                <ClipboardCheck size={18} style={{ color: "#2563eb", marginTop: 2 }} />
                <div>
                  <strong style={{ display: "block", fontSize: 14.5 }}>{c.fullName}</strong>
                  <span className="muted small">
                    {c.jobRoleTitle} · {c.unit}
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}

        {results.rooms.length > 0 && (
          <div className="stack-sm">
            <span className="eyebrow">Locaux & salles</span>
            {results.rooms.map((rm) => (
              <button
                key={`${rm.floorLabel}-${rm.code}`}
                type="button"
                className="checklist-item spotlight-result pressable"
                onClick={() => {
                  onNavigate("outils");
                  onClose();
                }}
              >
                <MapPin size={18} style={{ color: "#0d9488", marginTop: 2 }} />
                <div>
                  <strong style={{ display: "block", fontSize: 14.5 }}>
                    {rm.code} — {rm.name}
                  </strong>
                  <span className="muted small">
                    {rm.floorLabel}
                    {rm.side ? ` · Côté ${rm.side}` : ""}
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}

        {results.software.length > 0 && (
          <div className="stack-sm">
            <span className="eyebrow">Logiciels & méthodes</span>
            {results.software.map((s) => (
              <button
                key={s.id}
                type="button"
                className="checklist-item spotlight-result pressable"
                onClick={() => {
                  onNavigate("outils");
                  onClose();
                }}
              >
                <Laptop size={18} style={{ color: s.accent, marginTop: 2 }} />
                <div>
                  <strong style={{ display: "block", fontSize: 14.5 }}>{s.name}</strong>
                  <span className="muted small">{s.summary}</span>
                </div>
              </button>
            ))}
          </div>
        )}

        {results.meetings.length > 0 && (
          <div className="stack-sm">
            <span className="eyebrow">Réunions</span>
            {results.meetings.map((m) => (
              <button
                key={m.id}
                type="button"
                className="checklist-item spotlight-result pressable"
                onClick={() => {
                  onNavigate("outils");
                  onClose();
                }}
              >
                <Calendar size={18} style={{ color: "#7c3aed", marginTop: 2 }} />
                <div>
                  <strong style={{ display: "block", fontSize: 14.5 }}>{m.title}</strong>
                  <span className="muted small">
                    {m.day} · {m.time} · {m.location}
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}

        {results.glossary.length > 0 && (
          <div className="stack-sm">
            <span className="eyebrow">Glossaire</span>
            {results.glossary.map((g) => (
              <div key={g.acronym} className="checklist-item">
                <BookOpen size={18} style={{ color: "#d97706", marginTop: 2 }} />
                <div>
                  <strong style={{ display: "block", fontSize: 14.5 }}>
                    {g.acronym} — {g.full}
                  </strong>
                  <span className="muted small">{g.definition}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </GlassSheet>
  );
}
