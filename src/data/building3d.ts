import type { FloorRoom } from "../types/models";

export type RoomCategory3D = FloorRoom["category"] | "Circulation" | "Technique";

export interface Room3D {
  id: string;
  code: string;
  name: string;
  floorId: Floor3DId;
  category: RoomCategory3D;
  note?: string;
  // Center X, Z and dimensions W (X), D (Z) on the architectural grid (~36 x 14)
  x: number;
  z: number;
  w: number;
  d: number;
  height?: number;
  showLabel?: boolean;
}

export type Floor3DId = "rdc" | "u1" | "u2" | "u3" | "e4";

export interface Floor3DConfig {
  id: Floor3DId;
  label: string;
  shortLabel: string;
  y: number;
  slabW: number;
  slabD: number;
  slabX: number;
  slabZ: number;
  subtitle: string;
  rooms: Room3D[];
}

export const CATEGORY_COLORS_3D: Record<RoomCategory3D, string> = {
  Soins: "#0ea5e9",
  Bureau: "#6366f1",
  Résidents: "#10b981",
  Activité: "#a855f7",
  Logistique: "#f59e0b",
  Pause: "#14b8a6",
  Circulation: "#64748b",
  Technique: "#475569",
};

function buildUnitRooms(
  floorId: "u1" | "u2" | "u3",
  prefix: "1" | "2" | "3",
  centerNorth: { code: string; name: string; category: RoomCategory3D; note?: string },
  rightBottomHub: { code: string; name: string; category: RoomCategory3D; note?: string },
  rightFarTop: { code: string; name: string; category: RoomCategory3D; note?: string },
  rightFarBottom: { code: string; name: string; category: RoomCategory3D; note?: string },
  ch212BathNote?: string
): Room3D[] {
  const nursingBase = prefix === "2" ? "256" : `${prefix}57`;
  return [
    // Circulation & far left
    { id: `${floorId}-esc-a`, code: "Esc. A", name: "Escalier A", floorId, category: "Circulation", x: -16.8, z: -3.6, w: 2.2, d: 5.0, showLabel: true },
    { id: `${floorId}-charge`, code: `${prefix}53`, name: "Local charge fauteuils", floorId, category: "Logistique", x: -16.8, z: 3.6, w: 2.2, d: 4.8, showLabel: true },

    // Left wing resident rooms (top: 05-08, bottom: 04-01)
    { id: `${floorId}-ch05`, code: `${prefix}05`, name: `Chambre ${prefix}05`, floorId, category: "Résidents", x: -13.9, z: -3.6, w: 2.3, d: 5.0 },
    { id: `${floorId}-ch06`, code: `${prefix}06`, name: `Chambre ${prefix}06`, floorId, category: "Résidents", x: -11.4, z: -3.6, w: 2.3, d: 5.0 },
    { id: `${floorId}-ch07`, code: `${prefix}07`, name: `Chambre ${prefix}07`, floorId, category: "Résidents", x: -8.9, z: -3.6, w: 2.3, d: 5.0 },
    { id: `${floorId}-ch08`, code: `${prefix}08`, name: `Chambre ${prefix}08`, floorId, category: "Résidents", x: -6.4, z: -3.6, w: 2.3, d: 5.0 },

    { id: `${floorId}-ch04`, code: `${prefix}04`, name: `Chambre ${prefix}04`, floorId, category: "Résidents", x: -13.9, z: 3.6, w: 2.3, d: 4.8 },
    { id: `${floorId}-ch03`, code: `${prefix}03`, name: `Chambre ${prefix}03`, floorId, category: "Résidents", x: -11.4, z: 3.6, w: 2.3, d: 4.8 },
    { id: `${floorId}-ch02`, code: `${prefix}02`, name: `Chambre ${prefix}02`, floorId, category: "Résidents", x: -8.9, z: 3.6, w: 2.3, d: 4.8 },
    { id: `${floorId}-ch01`, code: `${prefix}01`, name: `Chambre ${prefix}01`, floorId, category: "Résidents", x: -6.4, z: 3.6, w: 2.3, d: 4.8 },

    // Center-left block
    { id: `${floorId}-asc-l`, code: `${prefix}54.1`, name: "Ascenseur Ouest", floorId, category: "Circulation", x: -3.8, z: -3.6, w: 2.1, d: 5.0 },
    { id: `${floorId}-poste`, code: `${prefix}54`, name: "Poste de soin / Bureau soignants", floorId, category: "Soins", note: "Plan d'accompagnement & transmissions", x: -1.1, z: -3.6, w: 2.9, d: 5.0, showLabel: true },
    { id: `${floorId}-sale`, code: `${prefix}52`, name: "Salle linge sale & local poubelle", floorId, category: "Logistique", x: -4.1, z: 3.6, w: 1.7, d: 4.8 },
    { id: `${floorId}-plonge`, code: `${prefix}51`, name: "Office plonge", floorId, category: "Logistique", x: -2.45, z: 2.45, w: 1.4, d: 2.5 },
    { id: `${floorId}-office`, code: `${prefix}50`, name: "Office cuisine", floorId, category: "Logistique", x: -2.45, z: 4.85, w: 1.4, d: 2.3, showLabel: true },

    // Central lounge & North key room
    { id: `${floorId}-pdv`, code: `PDV ${prefix}`, name: `Pièce de vie Unité ${prefix}`, floorId, category: "Pause", note: "Espace collectif de vie et repas", x: 0.9, z: 3.6, w: 4.9, d: 4.8, height: 1.0, showLabel: true },
    {
      id: `${floorId}-cn`,
      code: centerNorth.code,
      name: centerNorth.name,
      floorId,
      category: centerNorth.category,
      note: centerNorth.note,
      x: 2.4,
      z: -3.6,
      w: 3.6,
      d: 5.0,
      showLabel: true,
    },
    { id: `${floorId}-asc-r`, code: "ASC", name: "Ascenseur Central Est", floorId, category: "Circulation", x: 5.3, z: -3.6, w: 1.9, d: 5.0 },

    // Right-center nursing/linen/wc block
    { id: `${floorId}-nurs2`, code: `${nursingBase}.2`, name: "Salle de nursing & draps propres", floorId, category: "Logistique", x: 4.1, z: 3.6, w: 1.5, d: 4.8 },
    { id: `${floorId}-nurs1`, code: `${nursingBase}.1`, name: "Lingerie (machine à laver & chariot)", floorId, category: "Logistique", x: 5.7, z: 3.6, w: 1.5, d: 4.8 },
    { id: `${floorId}-rhub`, code: rightBottomHub.code, name: rightBottomHub.name, floorId, category: rightBottomHub.category, note: rightBottomHub.note, x: 7.3, z: 3.6, w: 1.5, d: 4.8, showLabel: true },

    // Right wing resident rooms
    { id: `${floorId}-ch16`, code: `${prefix}16`, name: `Chambre ${prefix}16`, floorId, category: "Résidents", x: 7.7, z: -3.6, w: 2.3, d: 5.0 },
    { id: `${floorId}-ch15`, code: `${prefix}15`, name: `Chambre ${prefix}15`, floorId, category: "Résidents", x: 10.2, z: -3.6, w: 2.3, d: 5.0 },
    { id: `${floorId}-ch14`, code: `${prefix}14`, name: `Chambre ${prefix}14`, floorId, category: "Résidents", x: 12.7, z: -3.6, w: 2.3, d: 5.0 },
    { id: `${floorId}-ch13`, code: `${prefix}13`, name: `Chambre ${prefix}13`, floorId, category: "Résidents", x: 15.1, z: -3.6, w: 2.1, d: 5.0 },

    { id: `${floorId}-ch09`, code: `${prefix}09`, name: `Chambre ${prefix}09`, floorId, category: "Résidents", x: 9.4, z: 3.6, w: 2.0, d: 4.8 },
    { id: `${floorId}-ch10`, code: `${prefix}10`, name: `Chambre ${prefix}10`, floorId, category: "Résidents", x: 11.5, z: 3.6, w: 2.0, d: 4.8 },
    { id: `${floorId}-ch11`, code: `${prefix}11`, name: `Chambre ${prefix}11`, floorId, category: "Résidents", x: 13.6, z: 3.6, w: 2.0, d: 4.8 },
    {
      id: `${floorId}-ch12`,
      code: `${prefix}12`,
      name: ch212BathNote ? `Chambre ${prefix}12 / Baignoire thér.` : `Chambre ${prefix}12`,
      floorId,
      category: ch212BathNote ? "Soins" : "Résidents",
      note: ch212BathNote,
      x: 15.7,
      z: 3.6,
      w: 2.0,
      d: 4.8,
      showLabel: Boolean(ch212BathNote),
    },

    // Far right block
    { id: `${floorId}-esc-b`, code: "Esc. B", name: "Escalier B", floorId, category: "Circulation", x: 17.5, z: -3.6, w: 2.2, d: 5.0, showLabel: true },
    { id: `${floorId}-rft`, code: rightFarTop.code, name: rightFarTop.name, floorId, category: rightFarTop.category, note: rightFarTop.note, x: 17.7, z: 1.9, w: 2.0, d: 2.4 },
    { id: `${floorId}-rfb`, code: rightFarBottom.code, name: rightFarBottom.name, floorId, category: rightFarBottom.category, note: rightFarBottom.note, x: 17.7, z: 4.6, w: 2.0, d: 2.6, showLabel: true },
  ];
}

export const BUILDING_FLOORS_3D: Floor3DConfig[] = [
  {
    id: "rdc",
    label: "Rez-de-chaussée (RDC)",
    shortLabel: "RDC",
    y: 0,
    slabW: 38.5,
    slabD: 13.2,
    slabX: 0.4,
    slabZ: 0,
    subtitle: "Accueil de Jour, ATA, Direction, Médecins, Éducateurs, Rééducation & Snoezelen",
    rooms: [
      { id: "rdc-esc-a", code: "Esc. A", name: "Escalier A", floorId: "rdc", category: "Circulation", x: -17.1, z: -3.6, w: 2.2, d: 5.0, showLabel: true },
      { id: "rdc-006", code: "Ch. 006", name: "Chambre colocation ATA", floorId: "rdc", category: "Résidents", note: "Douche ATA adjacente", x: -14.1, z: -3.6, w: 2.6, d: 5.0 },
      { id: "rdc-007", code: "Ch. 007", name: "Chambre colocation ATA", floorId: "rdc", category: "Résidents", x: -11.3, z: -3.6, w: 2.6, d: 5.0 },
      { id: "rdc-008", code: "Ch. 008", name: "Chambre colocation ATA", floorId: "rdc", category: "Résidents", x: -8.5, z: -3.6, w: 2.6, d: 5.0 },
      { id: "rdc-600", code: "600", name: "Salon ATA (+ WC)", floorId: "rdc", category: "Pause", note: "Espace collectif colocation ATA", x: -5.4, z: -3.6, w: 3.1, d: 5.0, showLabel: true },
      { id: "rdc-asc-l", code: "ASC", name: "Ascenseur Ouest", floorId: "rdc", category: "Circulation", x: -2.8, z: -3.6, w: 1.8, d: 5.0 },
      { id: "rdc-010", code: "010", name: "Bureau Assistante dir. & médicale", floorId: "rdc", category: "Bureau", x: 1.2, z: -3.6, w: 2.4, d: 5.0, showLabel: true },
      { id: "rdc-011", code: "011", name: "Salle photocopieuse", floorId: "rdc", category: "Logistique", x: 3.5, z: -3.6, w: 1.9, d: 5.0 },
      { id: "rdc-asc-r", code: "ASC", name: "Ascenseur Central Est", floorId: "rdc", category: "Circulation", x: 5.5, z: -3.6, w: 1.8, d: 5.0 },
      { id: "rdc-012", code: "012", name: "Bureau des Médecins", floorId: "rdc", category: "Soins", x: 7.7, z: -3.6, w: 2.2, d: 5.0, showLabel: true },
      { id: "rdc-013", code: "013", name: "Bureau des Éducateurs", floorId: "rdc", category: "Bureau", x: 10.0, z: -3.6, w: 2.1, d: 5.0, showLabel: true },
      { id: "rdc-014", code: "014", name: "Bureau Responsable MAS", floorId: "rdc", category: "Bureau", x: 12.2, z: -3.6, w: 2.0, d: 5.0, showLabel: true },
      { id: "rdc-015", code: "015", name: "Bureau Ergothérapeutes & Psychomotriciens", floorId: "rdc", category: "Bureau", x: 14.3, z: -3.6, w: 2.0, d: 5.0 },
      { id: "rdc-016", code: "016", name: "Salle de pratique Snoezelen", floorId: "rdc", category: "Activité", note: "Modulation sensorielle", x: 16.5, z: -3.6, w: 2.1, d: 5.0, showLabel: true },
      { id: "rdc-esc-b", code: "Esc. B", name: "Escalier B", floorId: "rdc", category: "Circulation", x: 18.6, z: -3.6, w: 1.8, d: 5.0, showLabel: true },

      // South wing RDC
      { id: "rdc-005", code: "005", name: "Studio ATA", floorId: "rdc", category: "Résidents", x: -16.1, z: 3.6, w: 3.0, d: 4.8, showLabel: true },
      { id: "rdc-004", code: "004", name: "Bureau Assistantes Sociales", floorId: "rdc", category: "Bureau", x: -13.1, z: 3.6, w: 2.5, d: 4.8, showLabel: true },
      { id: "rdc-003", code: "003", name: "Chambre Provisoire Ste Germaine", floorId: "rdc", category: "Résidents", x: -10.3, z: 3.6, w: 2.6, d: 4.8 },
      { id: "rdc-002", code: "002", name: "Accueil de Jour (AJ)", floorId: "rdc", category: "Résidents", note: "11 places en journée", x: -7.1, z: 3.6, w: 3.4, d: 4.8, showLabel: true },
      { id: "rdc-024", code: "024", name: "Salle de change / WC AJ", floorId: "rdc", category: "Soins", x: -4.4, z: 3.6, w: 1.7, d: 4.8 },
      { id: "rdc-023", code: "023", name: "Salle d'activité commune", floorId: "rdc", category: "Activité", x: -2.2, z: 3.6, w: 2.4, d: 4.8, showLabel: true },
      { id: "rdc-hall", code: "HALL", name: "Hall RDC & Sas d'entrée", floorId: "rdc", category: "Circulation", note: "Registre de présence hors transmissions", x: 1.1, z: 3.6, w: 3.8, d: 4.8, height: 0.9, showLabel: true },
      { id: "rdc-021", code: "021", name: "Salon des Familles", floorId: "rdc", category: "Pause", x: 4.3, z: 3.6, w: 2.2, d: 4.8, showLabel: true },
      { id: "rdc-022", code: "022", name: "Bureau commun", floorId: "rdc", category: "Bureau", x: 6.6, z: 3.6, w: 2.0, d: 4.8 },
      { id: "rdc-020", code: "020", name: "Salle d'Ergothérapie", floorId: "rdc", category: "Activité", note: "Staff MPR hebdomadaire", x: 9.2, z: 3.6, w: 2.8, d: 4.8, showLabel: true },
      { id: "rdc-019", code: "019", name: "Salle de Psychomotricité", floorId: "rdc", category: "Activité", x: 12.1, z: 3.6, w: 2.6, d: 4.8, showLabel: true },
      { id: "rdc-018", code: "018", name: "Salle de Kinésithérapie", floorId: "rdc", category: "Soins", x: 14.9, z: 3.6, w: 2.6, d: 4.8, showLabel: true },
      { id: "rdc-017", code: "017", name: "Local ménage", floorId: "rdc", category: "Logistique", x: 17.5, z: 3.6, w: 2.2, d: 4.8 },
    ],
  },
  {
    id: "u1",
    label: "1er étage — Unité 1",
    shortLabel: "U1",
    y: 4.0,
    slabW: 38.0,
    slabD: 12.6,
    slabX: 0.4,
    slabZ: 0,
    subtitle: "Infirmerie principale (155), Bureau Gouvernante (156) & Chambres 101–116",
    rooms: buildUnitRooms(
      "u1",
      "1",
      { code: "155", name: "Infirmerie MAS", category: "Soins", note: "Classeur de survie IDE & urgences" },
      { code: "157", name: "Toilettes personnel", category: "Pause" },
      { code: "156.1", name: "Réserve Logistique", category: "Logistique" },
      { code: "156", name: "Bureau Gouvernante", category: "Bureau", note: "Resp. Logistique Hôtelière" }
    ),
  },
  {
    id: "u2",
    label: "2e étage — Unité 2",
    shortLabel: "U2",
    y: 8.0,
    slabW: 38.0,
    slabD: 12.6,
    slabX: 0.4,
    slabZ: 0,
    subtitle: "Bureau Cheffes / IDEC (255), Baignoire thérapeutique & Chambres 201–216",
    rooms: buildUnitRooms(
      "u2",
      "2",
      { code: "255", name: "Bureau Cheffes / IDEC", category: "Bureau", note: "Encadrement & coordination soins" },
      { code: "256", name: "Accès nursing / lingerie", category: "Logistique" },
      { code: "256.3", name: "Dégagement / Ascenseur", category: "Circulation" },
      { code: "ASC", name: "Ascenseur Est", category: "Circulation" },
      "Salle avec baignoire thérapeutique adjacente à la Ch. 212"
    ),
  },
  {
    id: "u3",
    label: "3e étage — Unité 3",
    shortLabel: "U3",
    y: 12.0,
    slabW: 38.0,
    slabD: 12.6,
    slabX: 0.4,
    slabZ: 0,
    subtitle: "Bureau Psychologues (355), Vestiaires IDE (357) & Chambres 301–316",
    rooms: buildUnitRooms(
      "u3",
      "3",
      { code: "355", name: "Bureau des Psychologues", category: "Bureau", note: "Espace confidentiel" },
      { code: "357", name: "Réserve & Vestiaires IDE", category: "Soins" },
      { code: "356", name: "Local technique / annexe", category: "Logistique" },
      { code: "ASC", name: "Ascenseur Est", category: "Circulation" }
    ),
  },
  {
    id: "e4",
    label: "4e étage — Espaces communs",
    shortLabel: "4e",
    y: 16.0,
    slabW: 25.0,
    slabD: 10.6,
    slabX: 6.5,
    slabZ: 0,
    subtitle: "Salle de pause (403), Salle de réunion (402), Réserves & Locaux techniques",
    rooms: [
      { id: "e4-esc-b", code: "Esc. B", name: "Escalier B", floorId: "e4", category: "Circulation", x: -4.2, z: 2.2, w: 2.4, d: 4.8, showLabel: true },
      { id: "e4-401", code: "401", name: "Local technique / électrique", floorId: "e4", category: "Technique", x: -4.2, z: -2.4, w: 2.4, d: 4.0, showLabel: true },
      { id: "e4-400", code: "400", name: "Réserve éducative", floorId: "e4", category: "Logistique", x: -0.9, z: 2.2, w: 3.1, d: 4.8, showLabel: true },
      { id: "e4-402", code: "402", name: "Salle de réunion MAS", floorId: "e4", category: "Bureau", note: "PP, COPIL, transmissions 14h", x: 2.4, z: 2.2, w: 3.0, d: 4.8, showLabel: true },
      { id: "e4-403", code: "403", name: "Salle de pause équipe & Réserve rééduc.", floorId: "e4", category: "Pause", note: "Salle de pause tous professionnels", x: 5.7, z: 2.2, w: 3.0, d: 4.8, showLabel: true },
      { id: "e4-404", code: "404", name: "Salle annexe", floorId: "e4", category: "Logistique", x: 8.8, z: 2.2, w: 2.6, d: 4.8 },
      { id: "e4-asc", code: "ASC", name: "Ascenseur", floorId: "e4", category: "Circulation", x: 11.4, z: 2.2, w: 1.9, d: 4.8 },
      { id: "e4-405", code: "405", name: "Local TGS", floorId: "e4", category: "Technique", x: 8.2, z: -2.4, w: 2.6, d: 4.0 },
      { id: "e4-406", code: "406", name: "Local CTA (Technique)", floorId: "e4", category: "Technique", x: 14.9, z: 0, w: 4.6, d: 8.8, showLabel: true },
    ],
  },
];

export const ALL_ROOMS_3D: Room3D[] = BUILDING_FLOORS_3D.flatMap((f) => f.rooms);
