/**
 * Client BDPM (Base de Données Publique des Médicaments) résilient.
 * Source : https://guilitkaludevi-creator.github.io/bdpm-open-api/
 * Licence Ouverte / Open Licence version 2.0 (Etalab) — sans altération des données.
 */
import { withRetryBackoff } from "./resilience";

export const BDPM_BASE_URL =
  "https://guilitkaludevi-creator.github.io/bdpm-open-api";

export const BDPM_LICENSE_INFO = {
  name: "Licence Ouverte / Open Licence version 2.0 (Etalab)",
  url: "https://www.etalab.gouv.fr/licence-ouverte-open-licence/",
  attribution:
    "Source : Base de Données Publique des Médicaments (BDPM) — ANSM / HAS / UNCAM — data.gouv.fr",
};

export interface BdpmHealth {
  status: string;
  lastSyncAt: string;
  totalSpecialites: number;
}

export interface BdpmSearchHit {
  cis: string;
  denomination: string;
  forme: string;
  commercialisee: boolean;
  substances: string;
  cip13List: string;
  generiqueGroupId: string;
  hasImportantInfo: boolean;
}

export interface BdpmMedication {
  cis: string;
  denomination: string;
  forme: string;
  voies: string;
  statutAmm: string;
  commercialisation: string;
  titulaire: string;
  mitm?: boolean;
  rcpUrl: string;
  noticeUrl: string;
  ficheUrl: string;
  presentations: Array<{
    cip7: string;
    cip13: string;
    libelle: string;
    prixHonoraires: string;
    prixHorsHonoraires: string;
    tauxRemboursement: string;
  }>;
  compositions: Array<{
    substance: string;
    dosage: string;
    referenceDosage: string;
    nature: string;
  }>;
  cpd: string[];
  generiqueGroup: {
    id: string;
    libelle: string;
    equivalents?: Array<{ cis: string; denomination: string }>;
  } | null;
  infosImportantes: Array<{
    dateDebut: string;
    message: string;
    url?: string;
  }>;
}

type RawRow = [string, string, string, number, string, string, string, number];

let indexCache: Array<BdpmSearchHit & { _norm: string }> | null = null;
let indexPromise: Promise<Array<BdpmSearchHit & { _norm: string }>> | null = null;
let healthPromise: Promise<BdpmHealth> | null = null;
const cisCache = new Map<string, Promise<Record<string, BdpmMedication>>>();
const cipCache = new Map<string, Promise<Record<string, string>>>();

function norm(s: string): string {
  return String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

async function fetchJson<T>(url: string, label: string): Promise<T> {
  return withRetryBackoff(async () => {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 15000);
    try {
      const r = await fetch(url, { signal: controller.signal });
      if (!r.ok) throw new Error(`HTTP ${r.status} (${label})`);
      return (await r.json()) as T;
    } finally {
      clearTimeout(t);
    }
  }, label);
}

export async function getBdpmHealth(): Promise<BdpmHealth> {
  if (!healthPromise) {
    healthPromise = fetchJson<BdpmHealth>(
      `${BDPM_BASE_URL}/health.json?t=${Math.floor(Date.now() / 60000)}`,
      "bdpm_health"
    ).catch((e) => {
      healthPromise = null;
      throw e;
    });
  }
  return healthPromise;
}

async function loadIndex() {
  if (indexCache) return indexCache;
  if (!indexPromise) {
    indexPromise = fetchJson<RawRow[]>(
      `${BDPM_BASE_URL}/search-index.json`,
      "bdpm_index"
    )
      .then((rows) => {
        indexCache = rows.map((r) => ({
          cis: r[0],
          denomination: r[1],
          forme: r[2],
          commercialisee: r[3] === 1,
          substances: r[4] || "",
          cip13List: r[5] || "",
          generiqueGroupId: r[6] || "",
          hasImportantInfo: r[7] === 1,
          _norm: norm(`${r[0]} ${r[1]} ${r[4]} ${r[5]}`),
        }));
        return indexCache;
      })
      .catch((e) => {
        indexPromise = null;
        throw e;
      });
  }
  return indexPromise;
}

export async function getBdpmByCis(cis: string): Promise<BdpmMedication | null> {
  const clean = String(cis || "").replace(/\D/g, "");
  if (clean.length < 7) return null;
  const k = clean.slice(-2);
  if (!cisCache.has(k)) {
    cisCache.set(
      k,
      fetchJson<Record<string, BdpmMedication>>(
        `${BDPM_BASE_URL}/by-cis/${k}.json`,
        `bdpm_cis_${k}`
      ).catch((e) => {
        cisCache.delete(k);
        throw e;
      })
    );
  }
  const shard = await cisCache.get(k)!;
  return shard[clean] ?? null;
}

export async function getBdpmByCip(cip: string): Promise<BdpmMedication | null> {
  const clean = String(cip || "").replace(/\D/g, "");
  if (clean.length !== 7 && clean.length !== 13) return null;
  const k = clean.slice(-2);
  if (!cipCache.has(k)) {
    cipCache.set(
      k,
      fetchJson<Record<string, string>>(
        `${BDPM_BASE_URL}/by-cip/${k}.json`,
        `bdpm_cip_${k}`
      ).catch((e) => {
        cipCache.delete(k);
        throw e;
      })
    );
  }
  const shard = await cipCache.get(k)!;
  return shard[clean] ? getBdpmByCis(shard[clean]) : null;
}

export async function searchBdpm(
  query: string,
  options?: { limit?: number; onlyCommercialized?: boolean; onlyGenerics?: boolean }
): Promise<BdpmSearchHit[]> {
  const limit = options?.limit ?? 25;
  const q = norm(query);
  if (q.length < 2) return [];
  const digits = String(query || "").replace(/\s+/g, "");
  if (/^\d{13}$/.test(digits) || /^\d{7}$/.test(digits)) {
    const byCip = await getBdpmByCip(digits).catch(() => null);
    if (byCip) {
      return [
        {
          cis: byCip.cis,
          denomination: byCip.denomination,
          forme: byCip.forme,
          commercialisee: byCip.commercialisation === "Commercialisée",
          substances: byCip.compositions
            .filter((c) => c.nature === "SA")
            .map((c) => c.substance)
            .slice(0, 4)
            .join(", "),
          cip13List: byCip.presentations.map((p) => p.cip13).join(" "),
          generiqueGroupId: byCip.generiqueGroup?.id ?? "",
          hasImportantInfo: byCip.infosImportantes.length > 0,
        },
      ];
    }
  }
  const idx = await loadIndex();
  const tokens = q.split(/\s+/).filter(Boolean);
  const hits: BdpmSearchHit[] = [];
  for (const e of idx) {
    if (options?.onlyCommercialized && !e.commercialisee) continue;
    if (options?.onlyGenerics && !e.generiqueGroupId) continue;
    if (tokens.every((t) => e._norm.includes(t))) {
      hits.push({
        cis: e.cis,
        denomination: e.denomination,
        forme: e.forme,
        commercialisee: e.commercialisee,
        substances: e.substances,
        cip13List: e.cip13List,
        generiqueGroupId: e.generiqueGroupId,
        hasImportantInfo: e.hasImportantInfo,
      });
      if (hits.length >= limit * 4) break;
    }
  }
  hits.sort((a, b) => {
    const aS = norm(a.denomination).startsWith(q) ? 0 : 1;
    const bS = norm(b.denomination).startsWith(q) ? 0 : 1;
    return aS !== bS ? aS - bS : a.denomination.localeCompare(b.denomination, "fr");
  });
  return hits.slice(0, limit);
}
