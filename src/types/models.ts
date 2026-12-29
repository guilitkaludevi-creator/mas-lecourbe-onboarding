export type AccessRole = "nouvel_arrivant" | "intervenant" | "cadre" | "admin";

export type StakeholderKey =
  | "RH"
  | "DSI"
  | "CADRE"
  | "LOGISTIQUE"
  | "ADMIN"
  | "QUALITE";

export type ContractType =
  | "CDI"
  | "CDD"
  | "Alternant"
  | "Stagiaire"
  | "Vacataire";

export type TaskStatus = "todo" | "in_progress" | "blocked" | "done";

export type MilestoneKey =
  | "J-15"
  | "J-7"
  | "J-1"
  | "J0"
  | "J+7"
  | "J+30"
  | "J+60";

export type MasUnit =
  | "MAS Unité 1"
  | "MAS Unité 2"
  | "MAS Unité 3"
  | "Accueil de Jour"
  | "MDRA (Répit)"
  | "ATA (Appartements)"
  | "Transversal / Direction";

export type NavTab =
  | "accueil"
  | "parcours"
  | "metiers"
  | "outils"
  | "bdpm"
  | "documents"
  | "suivi"
  | "compte";

export type DocCategory =
  | "Livret d'accueil"
  | "Fiches méthodes"
  | "Protocoles"
  | "RH & Vie pratique"
  | "Qualité & Ageval"
  | "Formation";

export type DocKind = "file" | "link" | "note";

export interface MasDocument {
  id: string;
  title: string;
  category: DocCategory;
  kind: DocKind;
  summary: string;
  targetRoleIds: string[]; // empty = all roles
  pinned: boolean;
  externalUrl: string;
  bodyText: string;
  fileName: string;
  fileMimeType: string;
  fileSize: number;
  createdByUid: string;
  createdByName: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MasDocumentFile {
  docId: string;
  fileName: string;
  mimeType: string;
  dataUrl: string;
  updatedAt?: unknown;
}

export type ChecklistPhase = "Avant J1" | "Jour J" | "Semaine 1" | "Mois 1";

export interface RoleChecklistItem {
  id: string;
  phase: ChecklistPhase;
  label: string;
  detail?: string;
}

export type RoleFamily =
  | "Soins & Médical"
  | "Éducatif & Social"
  | "Rééducation & Psy"
  | "Encadrement & Admin"
  | "Hôtellerie & Logistique"
  | "Accueil temporaire";

export interface JobRoleGuide {
  id: string;
  title: string;
  shortLabel: string;
  family: RoleFamily;
  colorAccent: string;
  iconName: string;
  summary: string;
  location: string;
  scheduleAndBreaks: string[];
  reportingTo: string;
  keyTools: string[];
  keyMeetings: string[];
  essentials: string[];
  checklist: RoleChecklistItem[];
  watchouts: string[];
}

export interface FloorRoom {
  code: string;
  name: string;
  side?: "Gauche" | "Droite" | "Central";
  category: "Résidents" | "Soins" | "Bureau" | "Logistique" | "Activité" | "Pause";
  note?: string;
}

export interface FloorPlanFloor {
  id: string;
  label: string;
  shortLabel: string;
  subtitle: string;
  rooms: FloorRoom[];
}

export interface MeetingItem {
  id: string;
  title: string;
  day: string;
  time: string;
  frequency: "Journalière" | "Hebdomadaire" | "Cycle 3 sem." | "Mensuelle" | "Trimestrielle";
  participants: string;
  location: string;
  purpose: string;
}

export interface SoftwareStep {
  title: string;
  detail: string;
}

export interface SoftwareGuide {
  id: string;
  name: string;
  category: "Accès & Messagerie" | "Dossier Usager" | "Qualité" | "RH & Planning";
  badge: string;
  accent: string;
  summary: string;
  url?: string;
  loginFormat?: string;
  steps: SoftwareStep[];
  highlights?: string[];
  warning?: string;
}

export interface GlossaryItem {
  acronym: string;
  full: string;
  category: "Structure" | "Métier" | "Qualité & Droits" | "Logiciel & RH";
  definition: string;
}

export interface RoutingItem {
  id: string;
  topic: string;
  primary: string;
  secondary?: string;
  note: string;
  accent: string;
}

export interface MasContact {
  id: string;
  roleTitle: string;
  department: "Direction" | "Soins" | "RH & Admin" | "Logistique" | "Urgence / Astreinte" | "Support SI";
  phone: string;
  email: string;
  availability: string;
  location: string;
  sortOrder: number;
  updatedAt?: unknown;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  accessRole: AccessRole;
  intervenantDepartment: StakeholderKey | "";
  jobRoleId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface MasQuiz {
  id: string;
  title: string;
  shortTitle: string;
  emoji: string;
  accent: string;
  description: string;
  questions: QuizQuestion[];
}

export interface CaseQuiz extends MasQuiz {
  caseId: string;
  enabled: boolean;
  sortOrder: number;
  updatedAt?: unknown;
}

export interface NewcomerModulesConfig {
  showWelcomeCard: boolean;
  showMealCard: boolean;
  showAppointments: boolean;
  showMissions: boolean;
  showTeamPrep: boolean;
  showQuizzes: boolean;
  show3DBackground: boolean;
}

export type QuizResultMap = Record<string, { score: number; total: number; bestPct: number }>;

export interface UserProgress {
  uid: string;
  jobRoleId: string;
  checkedItems: string[];
  notes?: string;
  quizScores?: QuizResultMap;
  updatedAt?: unknown;
}

export interface WelcomeInfo {
  welcomerName: string;
  welcomerRole: string;
  arrivalTime: string;
  meetingPoint: string;
  welcomeMessage: string;
  mealTime: string;
  mealLocation: string;
  mealCompanions: string;
  mealNote: string;
}

export type NewcomerTaskCategory = "document" | "rencontre" | "admin" | "terrain" | "formation";

export interface NewcomerTask {
  id: string;
  caseId: string;
  title: string;
  description: string;
  category: NewcomerTaskCategory;
  contactPerson: string;
  location: string;
  milestone: MilestoneKey;
  dueDate: string; // YYYY-MM-DD
  completed: boolean;
  completedAt?: unknown;
  newcomerNote: string;
  assignedByName: string;
  sortOrder: number;
  updatedByUid: string;
  updatedAt?: unknown;
}

export type AppointmentStatus = "scheduled" | "confirmed" | "done" | "cancelled";

export interface OnboardingAppointment {
  id: string;
  caseId: string;
  title: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  duration: string;
  location: string;
  withPerson: string;
  topic: string;
  linkedTaskTitle: string;
  status: AppointmentStatus;
  createdByUid: string;
  updatedAt?: unknown;
}

export type CaseStatus = "planned" | "active" | "completed" | "archived";

export interface OnboardingCase {
  id: string;
  fullName: string;
  jobRoleId: string;
  jobRoleTitle: string;
  unit: MasUnit;
  contractType: ContractType;
  startDate: string; // YYYY-MM-DD
  tutorName: string;
  managerName: string;
  managerUid: string;
  candidateEmail?: string;
  linkedUid?: string;
  welcomeInfo?: WelcomeInfo;
  enabledModules?: NewcomerModulesConfig;
  status: CaseStatus;
  notes: string;
  totalTasks: number;
  doneTasks: number;
  blockedTasks: number;
  newcomerTotalTasks?: number;
  newcomerDoneTasks?: number;
  createdByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OnboardingTask {
  id: string;
  caseId: string;
  title: string;
  description: string;
  stakeholder: StakeholderKey;
  milestone: MilestoneKey;
  dueDate: string; // YYYY-MM-DD
  status: TaskStatus;
  priority: "normale" | "haute";
  note: string;
  sortOrder: number;
  completedByUid?: string;
  completedAt?: unknown;
  updatedByUid?: string;
  updatedAt?: unknown;
}

export interface StakeholderMeta {
  key: StakeholderKey;
  label: string;
  shortLabel: string;
  color: string;
  description: string;
  examples: string[];
}
