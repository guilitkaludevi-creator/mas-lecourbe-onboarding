import { useEffect, useState } from "react";
import { AlertTriangle, ExternalLink, Pill, Search, ShieldCheck } from "lucide-react";
import {
  BDPM_LICENSE_INFO,
  getBdpmByCis,
  getBdpmHealth,
  searchBdpm,
  type BdpmHealth,
  type BdpmMedication,
  type BdpmSearchHit,
} from "../lib/bdpm";
import { safeExternalUrl } from "../lib/resilience";

export function BdpmPanel() {
  const [query, setQuery] = useState("");
  const [onlyComm, setOnlyComm] = useState(true);
  const [onlyGen, setOnlyGen] = useState(false);
  const [hits, setHits] = useState<BdpmSearchHit[]>([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [selected, setSelected] = useState<BdpmMedication | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [health, setHealth] = useState<BdpmHealth | null>(null);

  useEffect(() => {
    getBdpmHealth().then(setHealth).catch(() => setHealth(null));
  }, []);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setHits([]);
      setErr(null);
      return;
    }
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setErr(null);
      try {
        setHits(
          await searchBdpm(q, {
            limit: 25,
            onlyCommercialized: onlyComm,
            onlyGenerics: onlyGen,
          })
        );
      } catch (e) {
        setErr(e instanceof Error ? e.message : "Erreur réseau BDPM.");
      } finally {
        setLoading(false);
      }
    }, 220);
    return () => window.clearTimeout(timer);
  }, [query, onlyComm, onlyGen]);

  async function openCis(cis: string) {
    setDetailLoading(true);
    setErr(null);
    try {
      setSelected(await getBdpmByCis(cis));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Impossible de charger la fiche.");
    } finally {
      setDetailLoading(false);
    }
  }

  return (
    <section className="page-stack" style={{ display: "grid", gap: 14 }}>
      <div className="glass-card" style={{ padding: 18, display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 42, height: 42, borderRadius: 14, display: "grid", placeItems: "center", background: "rgba(2,132,199,.14)", color: "#0284c7" }}>
            <Pill size={20} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 19 }}>Référentiel Médicaments (BDPM)</h1>
            <p style={{ margin: 0, fontSize: 13, opacity: 0.78 }}>
              Recherche officielle par nom, DCI, CIS ou CIP13 — génériques, ruptures ANSM, RCP &amp; Notice
            </p>
          </div>
        </div>
        <span className="sync-pill">
          <ShieldCheck size={14} />
          <span>
            {health?.status === "ok"
              ? `Synchro ${new Date(health.lastSyncAt).toLocaleDateString("fr-FR")} · ${health.totalSpecialites.toLocaleString("fr-FR")} spéc.`
              : "BDPM prêt"}
          </span>
        </span>
      </div>

      <div className="glass-card" style={{ padding: 16, display: "grid", gap: 10 }}>
        <div style={{ position: "relative" }}>
          <Search size={16} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", opacity: 0.55 }} />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ex : Doliprane, Paracétamol, 60234100, 3400935955838…"
            aria-label="Rechercher un médicament BDPM"
            style={{ width: "100%", padding: "10px 14px 10px 36px", borderRadius: 12, border: "1px solid rgba(148,163,184,.4)", background: "rgba(255,255,255,.85)", color: "#0f172a", fontSize: 14 }}
          />
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 14, fontSize: 12.5 }}>
          <label style={{ display: "flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
            <input type="checkbox" checked={onlyComm} onChange={(e) => setOnlyComm(e.target.checked)} />
            Commercialisés uniquement
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
            <input type="checkbox" checked={onlyGen} onChange={(e) => setOnlyGen(e.target.checked)} />
            Avec groupe générique
          </label>
          <span style={{ marginLeft: "auto", opacity: 0.7 }}>
            {loading ? "Recherche…" : query.trim().length >= 2 ? `${hits.length} résultat(s)` : "≥ 2 caractères"}
          </span>
        </div>
        {err && <div style={{ color: "#b91c1c", fontSize: 12.5 }}>{err}</div>}
      </div>

      <div style={{ display: "grid", gap: 14, gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))" }}>
        <div className="glass-card" style={{ padding: 12, maxHeight: 460, overflowY: "auto", display: "grid", gap: 8, alignContent: "start" }}>
          {hits.length === 0 && (
            <p style={{ margin: 4, fontSize: 13, opacity: 0.7 }}>
              {query.trim().length < 2 ? "Saisissez un médicament, une substance active ou un code CIS/CIP13." : loading ? "Chargement…" : "Aucun résultat."}
            </p>
          )}
          {hits.map((h) => (
            <button
              key={h.cis}
              type="button"
              onClick={() => void openCis(h.cis)}
              style={{
                textAlign: "left",
                padding: "10px 12px",
                borderRadius: 12,
                border: selected?.cis === h.cis ? "1px solid #0284c7" : "1px solid rgba(148,163,184,.25)",
                background: selected?.cis === h.cis ? "rgba(2,132,199,.12)" : "rgba(255,255,255,.5)",
                cursor: "pointer",
                color: "inherit",
              }}
            >
              <div style={{ fontWeight: 700, fontSize: 13 }}>{h.denomination}</div>
              <div style={{ fontSize: 11.5, opacity: 0.75, marginTop: 2 }}>
                CIS {h.cis} · {h.commercialisee ? "Commercialisé" : "Non comm."}
                {h.generiqueGroupId ? " · Générique" : ""}
                {h.hasImportantInfo ? " · Dispo ANSM" : ""}
              </div>
              {h.substances && <div style={{ fontSize: 11, opacity: 0.65 }}>{h.substances}</div>}
            </button>
          ))}
        </div>

        <div className="glass-card" style={{ padding: 16, maxHeight: 460, overflowY: "auto", fontSize: 13 }}>
          {detailLoading && <p style={{ opacity: 0.7 }}>Chargement de la fiche…</p>}
          {!detailLoading && !selected && (
            <p style={{ margin: 0, opacity: 0.72 }}>Sélectionnez un médicament pour afficher sa fiche officielle (CIP13, composition, génériques, alertes ANSM, RCP &amp; Notice).</p>
          )}
          {!detailLoading && selected && (
            <div style={{ display: "grid", gap: 10 }}>
              <h2 style={{ margin: 0, fontSize: 16 }}>{selected.denomination}</h2>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                <a href={safeExternalUrl(selected.rcpUrl)} target="_blank" rel="noopener noreferrer" className="sync-pill" style={{ textDecoration: "none", fontWeight: 600 }}>
                  RCP officiel <ExternalLink size={12} />
                </a>
                <a href={safeExternalUrl(selected.noticeUrl)} target="_blank" rel="noopener noreferrer" className="sync-pill" style={{ textDecoration: "none", fontWeight: 600 }}>
                  Notice patient <ExternalLink size={12} />
                </a>
                <a href={safeExternalUrl(selected.ficheUrl)} target="_blank" rel="noopener noreferrer" className="sync-pill" style={{ textDecoration: "none", fontWeight: 600 }}>
                  Fiche BDPM <ExternalLink size={12} />
                </a>
              </div>
              {selected.infosImportantes.map((i, idx) => (
                <div key={idx} style={{ padding: 8, borderRadius: 10, background: "rgba(245,158,11,.16)", border: "1px solid rgba(245,158,11,.4)", fontSize: 12, display: "flex", gap: 6 }}>
                  <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span><strong>ANSM ({i.dateDebut}) :</strong> {i.message}</span>
                </div>
              ))}
              <div style={{ fontSize: 12.5, lineHeight: 1.6 }}>
                <div><strong>CIS :</strong> <code>{selected.cis}</code></div>
                <div><strong>Forme :</strong> {selected.forme || "Non renseigné"}</div>
                <div><strong>Voies :</strong> {selected.voies || "Non renseigné"}</div>
                <div><strong>Titulaire :</strong> {selected.titulaire || "Non renseigné"}</div>
                <div><strong>CPD :</strong> {selected.cpd.length ? selected.cpd.join(" · ") : "Non renseigné"}</div>
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 12, marginBottom: 4 }}>Présentations ({selected.presentations.length})</div>
                {selected.presentations.slice(0, 8).map((p, i) => (
                  <div key={i} style={{ fontSize: 12, padding: "4px 0", borderBottom: "1px solid rgba(148,163,184,.2)" }}>
                    <code>{p.cip13 || p.cip7}</code> — {p.libelle} ({p.prixHonoraires || p.prixHorsHonoraires || "—"} €, {p.tauxRemboursement || "—"})
                  </div>
                ))}
              </div>
              {selected.generiqueGroup?.equivalents?.length ? (
                <div>
                  <div style={{ fontWeight: 700, fontSize: 12, marginBottom: 4 }}>Génériques équivalents</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {selected.generiqueGroup.equivalents.slice(0, 12).map((eq) => (
                      <button key={eq.cis} type="button" onClick={() => void openCis(eq.cis)} className="sync-pill" style={{ cursor: "pointer", fontSize: 11 }}>
                        {eq.denomination || `CIS ${eq.cis}`}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </div>
      </div>

      <div className="glass-card" style={{ padding: "10px 14px", fontSize: 11.5, opacity: 0.85 }}>
        {BDPM_LICENSE_INFO.attribution} ·{" "}
        <a href={BDPM_LICENSE_INFO.url} target="_blank" rel="noopener noreferrer" style={{ fontWeight: 600 }}>
          {BDPM_LICENSE_INFO.name} ↗
        </a>{" "}
        — Données officielles non altérées.{" "}
        <strong>
          Outil d&apos;information documentaire — Ne constitue ni un LAP, ni un LAD, ni un dispositif médical.
        </strong>
      </div>
    </section>
  );
}
