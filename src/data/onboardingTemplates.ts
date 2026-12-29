import { MAS_QUIZZES } from "./masQuizzes";
import type {
  CaseQuiz,
  ContractType,
  MasUnit,
  MilestoneKey,
  NewcomerModulesConfig,
  NewcomerTask,
  NewcomerTaskCategory,
  OnboardingAppointment,
  OnboardingCase,
  OnboardingTask,
  QuizResultMap,
  StakeholderKey,
  StakeholderMeta,
  WelcomeInfo,
} from "../types/models";

export const DEFAULT_NEWCOMER_MODULES: NewcomerModulesConfig = {
  showWelcomeCard: true,
  showMealCard: true,
  showAppointments: true,
  showMissions: true,
  showTeamPrep: true,
  showQuizzes: true,
  show3DBackground: true,
};

export function buildDefaultCaseQuizzes(
  selectedIds?: string[]
): Omit<CaseQuiz, "id" | "caseId">[] {
  return MAS_QUIZZES.map((q, idx) => ({
    title: q.title,
    shortTitle: q.shortTitle,
    emoji: q.emoji,
    accent: q.accent,
    description: q.description,
    enabled: !selectedIds || selectedIds.includes(q.id),
    sortOrder: idx + 1,
    questions: q.questions.map((item) => ({
      ...item,
      options: [...item.options],
    })),
  }));
}

export const NEWCOMER_CATEGORY_META: Record<
  NewcomerTaskCategory,
  { label: string; emoji: string; color: string }
> = {
  document: { label: "À lire", emoji: "📖", color: "#0ea5e9" },
  rencontre: { label: "Rencontres", emoji: "👋", color: "#10b981" },
  admin: { label: "Admin", emoji: "📝", color: "#6366f1" },
  terrain: { label: "Terrain", emoji: "🏥", color: "#f59e0b" },
  formation: { label: "Formation", emoji: "🎓", color: "#a855f7" },
};

export function buildDefaultWelcomeInfo(
  managerName = "Cheffe de service MAS",
  tutorName = "Référent·e d'équipe",
  unit: MasUnit = "MAS Unité 1"
): WelcomeInfo {
  return {
    welcomerName: managerName || "Encadrement MAS",
    welcomerRole: "Cadre d'accueil · Centre Lecourbe",
    arrivalTime: "08h45",
    meetingPoint: "Hall RDC — Bureau Assistante de direction (010)",
    welcomeMessage:
      "Bienvenue parmi nous ! Votre parcours est prêt : prenez le temps de découvrir vos missions, vos repères et nos équipes dès le premier jour.",
    mealTime: "12h15 – 13h00",
    mealLocation: "Salle de pause équipe — 4e étage (403)",
    mealCompanions: tutorName ? `${tutorName} & l'équipe ${unit}` : `L'équipe ${unit}`,
    mealNote:
      "CDI : commande repas avant le mercredi de la semaine N-1. Vacataires : prévoir son repas ou pause extérieure.",
  };
}

interface NewcomerBlueprint {
  title: string;
  description: string;
  category: NewcomerTaskCategory;
  contactPerson: string;
  location: string;
  milestone: MilestoneKey;
  when?: (jobRoleId: string, contractType: ContractType) => boolean;
}

const NEWCOMER_BLUEPRINTS: NewcomerBlueprint[] = [
  {
    title: "Lire le livret d'accueil & le règlement intérieur",
    description: "Prendre connaissance des règles de vie, horaires, sécurité et valeurs du Centre Lecourbe (disponible dans l'onglet Documents).",
    category: "document",
    contactPerson: "Assistante de direction",
    location: "Onglet Documents",
    milestone: "J0",
  },
  {
    title: "Signer le registre de présence (arrivée & départ)",
    description: "Obligatoire chaque jour : au 1er étage pendant les transmissions, sinon au RDC.",
    category: "admin",
    contactPerson: "Équipe / IDE",
    location: "1er étage / Hall RDC",
    milestone: "J0",
  },
  {
    title: "Rencontrer l'Assistante de direction (dossier & badge)",
    description: "Vérifier votre dossier administratif, mutuelle/transport et votre badge d'accès bâtiment.",
    category: "rencontre",
    contactPerson: "Assistante de direction",
    location: "RDC — Bureau 010",
    milestone: "J0",
    when: (_, c) => c !== "Vacataire",
  },
  {
    title: "Déposer les justificatifs diplôme / RPPS",
    description: "Présenter l'original du diplôme et transmettre votre numéro RPPS/ADELI.",
    category: "admin",
    contactPerson: "Assistante de direction",
    location: "RDC — Bureau 010",
    milestone: "J-1",
    when: (r) => HEALTH_PRO_ROLES.has(r),
  },
  {
    title: "Récupérer casier, clés et tenues de travail",
    description: "Passer voir la gouvernante pour votre casier sous-sol (ou gris étage si vacataire) et vos tenues.",
    category: "rencontre",
    contactPerson: "Gouvernante (Resp. Logistique)",
    location: "Unité 1 — Bureau 156",
    milestone: "J0",
  },
  {
    title: "Tester vos accès Windows, Outlook & NetSoins/NetVie",
    description: "Ouvrir une première session PC portable et vérifier vos droits métier (raccourci Win + L !).",
    category: "terrain",
    contactPerson: "Tuteur·rice / Support DSI",
    location: "Unité d'affectation",
    milestone: "J0",
    when: (_, c) => c !== "Vacataire",
  },
  {
    title: "Visiter l'unité, l'infirmerie (155) et la salle de pause (403)",
    description: "Repérer les issues de secours, les locaux linge/nursing, l'infirmerie et le plan 3D dans l'app.",
    category: "terrain",
    contactPerson: "Tuteur·rice / Cadre",
    location: "RDC → 4e étage",
    milestone: "J0",
  },
  {
    title: "Aller discuter avec l'éducateur·rice & l'équipe pluridisciplinaire",
    description: "Échanger 10 min sur les résidents suivis, leurs modes de communication et le planning d'activités.",
    category: "rencontre",
    contactPerson: "Éducateur·rice référent·e",
    location: "RDC — Bureau 013 / Unité",
    milestone: "J+7",
  },
  {
    title: "Lire la charte bientraitance & la fiche Ageval / FEI",
    description: "Savoir repérer, prévenir et déclarer un événement indésirable sur cmslecourbe.ageval.fr.",
    category: "document",
    contactPerson: "Référent·e Qualité / IDEC",
    location: "Onglet Documents & Ageval",
    milestone: "J+7",
  },
  {
    title: "Réussir au moins 2 quiz découverte MAS",
    description: "Score ≥ 75 % dans l'onglet Quiz pour valider vos repères essentiels de façon ludique.",
    category: "formation",
    contactPerson: "En autonomie",
    location: "Onglet Quiz MAS",
    milestone: "J+7",
  },
];

export function buildNewcomerTasksForArrival(
  jobRoleId: string,
  contractType: ContractType,
  startDate: string,
  assignedByName = "Direction MAS"
): Omit<NewcomerTask, "id" | "caseId">[] {
  return NEWCOMER_BLUEPRINTS.filter((bp) => (bp.when ? bp.when(jobRoleId, contractType) : true)).map(
    (bp, idx) => ({
      title: bp.title,
      description: bp.description,
      category: bp.category,
      contactPerson: bp.contactPerson,
      location: bp.location,
      milestone: bp.milestone,
      dueDate: addDaysISO(startDate, MILESTONE_OFFSETS[bp.milestone]),
      completed: false,
      newcomerNote: "",
      assignedByName,
      sortOrder: idx + 1,
      updatedByUid: "system",
    })
  );
}

export function buildDefaultAppointments(
  startDate: string,
  managerName = "Cheffe de service MAS",
  tutorName = "Tuteur·rice"
): Omit<OnboardingAppointment, "id" | "caseId">[] {
  return [
    {
      title: "Accueil Jour J & visite des locaux",
      date: startDate,
      time: "08:45",
      duration: "45 min",
      location: "Hall RDC → Unité & 4e étage",
      withPerson: managerName || "Cadre d'accueil",
      topic: "Remise badge/repères, tour complet RDC → 4e et présentation de l'équipe.",
      linkedTaskTitle: "Visiter l'unité, l'infirmerie (155) et la salle de pause (403)",
      status: "scheduled",
      createdByUid: "system",
    },
    {
      title: "Point retour d'intégration (J+7)",
      date: addDaysISO(startDate, 7),
      time: "14:30",
      duration: "30 min",
      location: "Bureau 255 (U2) ou 014 (RDC)",
      withPerson: `${managerName || "Cadre"} & ${tutorName || "Tuteur·rice"}`,
      topic: "Retour sur vos premières tâches, accès logiciels, repas et questions ouvertes.",
      linkedTaskTitle: "Tester vos accès Windows, Outlook & NetSoins/NetVie",
      status: "scheduled",
      createdByUid: "system",
    },
  ];
}

export const EMPTY_QUIZ_SCORES: QuizResultMap = {};

export const STAKEHOLDERS: StakeholderMeta[] = [
  {
    key: "RH",
    label: "Ressources Humaines",
    shortLabel: "RH",
    color: "#2563eb",
    description: "Contrat, DPAE, badges d'accès, Octime, mutuelle et médecine du travail.",
    examples: ["Préparer le badge", "Contrat & DPAE", "Affiliation mutuelle", "Visite SPST"],
  },
  {
    key: "DSI",
    label: "Direction des SI",
    shortLabel: "DSI",
    color: "#0ea5e9",
    description: "Matériel informatique, comptes Windows/Outlook et accès logiciels métier.",
    examples: ["PC portable / DECT", "Compte @fondation-sjd.fr", "Accès NetVie / NEXT", "Accès Ageval"],
  },
  {
    key: "CADRE",
    label: "Cadre recruteur",
    shortLabel: "Cadre",
    color: "#4f46e5",
    description: "Tuteur, doublure, accueil terrain, formation interne et bilans J+7/J+30.",
    examples: ["Désigner tuteur", "Planning doublure", "Visite RDC → 4e", "Bilan J+30"],
  },
  {
    key: "LOGISTIQUE",
    label: "Logistique & Gouvernante",
    shortLabel: "Logistique",
    color: "#d97706",
    description: "Casier, tenues de travail, clés spécifiques et circuits linge/repas.",
    examples: ["Attribution casier", "Tenues à la taille", "Clés zones", "Circuit linge/repas"],
  },
  {
    key: "ADMIN",
    label: "Assistante de direction",
    shortLabel: "Admin",
    color: "#0d9488",
    description: "Registre du personnel, annuaire, partage Outlook, repas et diplômes/RPPS.",
    examples: ["Annuaire interne", "Repas mercredi N-1", "Diplômes / RPPS", "Calendriers Outlook"],
  },
  {
    key: "QUALITE",
    label: "Qualité & Prévention",
    shortLabel: "Qualité",
    color: "#7c3aed",
    description: "Ageval, déclaration FEI, protocoles urgences/incendie et charte bientraitance.",
    examples: ["Sensibilisation Ageval", "Protocoles urgences", "Charte RGPD", "Classeur survie IDE"],
  },
];

export const STAKEHOLDER_MAP: Record<StakeholderKey, StakeholderMeta> = STAKEHOLDERS.reduce(
  (acc, item) => {
    acc[item.key] = item;
    return acc;
  },
  {} as Record<StakeholderKey, StakeholderMeta>
);

export const MILESTONE_OFFSETS: Record<MilestoneKey, number> = {
  "J-15": -15,
  "J-7": -7,
  "J-1": -1,
  J0: 0,
  "J+7": 7,
  "J+30": 30,
  "J+60": 60,
};

export function addDaysISO(dateStr: string, offsetDays: number): string {
  const base = new Date(`${dateStr}T12:00:00Z`);
  if (Number.isNaN(base.getTime())) return dateStr;
  base.setUTCDate(base.getUTCDate() + offsetDays);
  return base.toISOString().slice(0, 10);
}

interface TaskBlueprint {
  title: string;
  description: string;
  stakeholder: StakeholderKey;
  milestone: MilestoneKey;
  priority: "normale" | "haute";
  when?: (jobRoleId: string, contractType: ContractType) => boolean;
}

const HEALTH_PRO_ROLES = new Set([
  "ide",
  "idec",
  "medecin",
  "ergotherapeute",
  "psychomotricien",
  "psychologue",
]);

const CARE_ROLES = new Set(["as-aes-amp", "ide", "idec", "medecin", "stagiaire-vacataire"]);
const MANAGER_OR_ADMIN_ROLES = new Set(["cadre-direction", "idec", "assistante-direction", "gouvernante"]);
const NEEDS_LAPTOP_ROLES = new Set([
  "ide",
  "idec",
  "cadre-direction",
  "educateur",
  "ergotherapeute",
  "psychomotricien",
  "psychologue",
  "medecin",
  "ass",
  "assistante-direction",
  "gouvernante",
]);
const NEEDS_UNIFORM_ROLES = new Set(["as-aes-amp", "ide", "asr", "asl"]);

const BASE_BLUEPRINTS: TaskBlueprint[] = [
  // RH
  {
    title: "Contrat de travail & DPAE",
    description: "Édition du contrat (ou convention si stage), signature et déclaration préalable à l'embauche.",
    stakeholder: "RH",
    milestone: "J-15",
    priority: "haute",
    when: (_, c) => c !== "Stagiaire",
  },
  {
    title: "Validation convention de stage / alternance",
    description: "Collecter les signatures école/employeur/stagiaire et vérifier les assurances.",
    stakeholder: "RH",
    milestone: "J-15",
    priority: "haute",
    when: (_, c) => c === "Stagiaire" || c === "Alternant",
  },
  {
    title: "Préparation du badge d'accès bâtiment",
    description: "Créer, encoder et tester le badge (entrées principales, étages, pointeuse).",
    stakeholder: "RH",
    milestone: "J-7",
    priority: "haute",
  },
  {
    title: "Création fiche salarié dans Octime",
    description: "Paramétrer le cycle de travail, le contrat et les compteurs d'absences.",
    stakeholder: "RH",
    milestone: "J-7",
    priority: "normale",
    when: (_, c) => c !== "Stagiaire",
  },
  {
    title: "Affiliation mutuelle, prévoyance & transport",
    description: "Remettre le dossier mutuelle/prévoyance et récupérer le justificatif Navigo / transport.",
    stakeholder: "RH",
    milestone: "J0",
    priority: "normale",
    when: (_, c) => c === "CDI" || c === "CDD" || c === "Alternant",
  },
  {
    title: "Planification visite médicale SPST",
    description: "Prendre rendez-vous avec la médecine du travail dans le délai réglementaire.",
    stakeholder: "RH",
    milestone: "J+7",
    priority: "normale",
    when: (_, c) => c !== "Vacataire",
  },
  {
    title: "Remise livret d'accueil & règlement intérieur",
    description: "Faire signer l'accusé de réception des documents institutionnels et RH.",
    stakeholder: "RH",
    milestone: "J0",
    priority: "normale",
  },

  // DSI
  {
    title: "Création compte Windows & boîte @fondation-sjd.fr",
    description: "Générer l'identifiant (initiale.nom), le mot de passe initial et tester l'ouverture de session.",
    stakeholder: "DSI",
    milestone: "J-7",
    priority: "haute",
    when: (_, c) => c !== "Vacataire",
  },
  {
    title: "Préparation matériel informatique (PC portable / DECT)",
    description: "Configurer PC portable, chargeur, housse, Wi-Fi établissement et téléphone/DECT selon poste.",
    stakeholder: "DSI",
    milestone: "J-1",
    priority: "haute",
    when: (r) => NEEDS_LAPTOP_ROLES.has(r),
  },
  {
    title: "Création compte & profil métier NetSoins / NetVie",
    description: "Ouvrir les droits exacts selon le corps de métier (soins, éducatif, paramédical, psy, admin).",
    stakeholder: "DSI",
    milestone: "J-1",
    priority: "haute",
  },
  {
    title: "Activation accès NEXT / VivaLit",
    description: "Vérifier l'accès traçabilité soins/pesées ou transmettre les identifiants vacataire.",
    stakeholder: "DSI",
    milestone: "J-1",
    priority: "normale",
    when: (r) => CARE_ROLES.has(r),
  },
  {
    title: "Création accès Ageval (qualité & FEI)",
    description: "Ouvrir le compte nominatif sur cmslecourbe.ageval.fr pour consulter les protocoles et déclarer les FEI.",
    stakeholder: "DSI",
    milestone: "J0",
    priority: "normale",
  },
  {
    title: "Droits gestion Hublo & Octime (encadrement/admin)",
    description: "Activer les profils valideur/planificateur et tester la publication d'une mission.",
    stakeholder: "DSI",
    milestone: "J0",
    priority: "normale",
    when: (r) => MANAGER_OR_ADMIN_ROLES.has(r),
  },

  // CADRE
  {
    title: "Désignation d'un·e tuteur·rice / parrain·ne",
    description: "Nommer le référent d'intégration chargé de la doublure et du suivi quotidien.",
    stakeholder: "CADRE",
    milestone: "J-7",
    priority: "haute",
  },
  {
    title: "Élaboration du planning de doublure J1–J5",
    description: "Planifier les créneaux de doublure et prévenir l'équipe de l'arrivée.",
    stakeholder: "CADRE",
    milestone: "J-1",
    priority: "haute",
  },
  {
    title: "Accueil Jour J, présentation équipe & visite RDC → 4e",
    description: "Tour complet des unités (U1–U3), infirmerie 155, salle de pause 403, rééducation, AJ/MDRA/ATA.",
    stakeholder: "CADRE",
    milestone: "J0",
    priority: "haute",
  },
  {
    title: "Remise fiche de poste & fiche réflexe métier",
    description: "Présenter les horaires, pauses, contacts d'astreinte et priorités de la structure.",
    stakeholder: "CADRE",
    milestone: "J0",
    priority: "normale",
  },
  {
    title: "Inscription formation interne NetVie (2h30)",
    description: "Planifier la session de prise en main opérationnelle en environnement réel supervisé.",
    stakeholder: "CADRE",
    milestone: "J+7",
    priority: "normale",
  },
  {
    title: "Point d'étape J+7 (ressenti & ajustements)",
    description: "Entretien court de vérification : accès outils, intégration équipe, questions urgentes.",
    stakeholder: "CADRE",
    milestone: "J+7",
    priority: "normale",
  },
  {
    title: "Bilan d'intégration J+30",
    description: "Évaluation des premiers acquis, autonomie sur les outils et axes de progression.",
    stakeholder: "CADRE",
    milestone: "J+30",
    priority: "haute",
  },
  {
    title: "Bilan fin de période d'essai (J+60)",
    description: "Validation définitive de l'intégration ou renouvellement motivé avec le service RH.",
    stakeholder: "CADRE",
    milestone: "J+60",
    priority: "normale",
    when: (_, c) => c === "CDI" || c === "CDD",
  },

  // LOGISTIQUE
  {
    title: "Attribution casier personnel (sous-sol ou étage)",
    description: "Attribuer un casier fixe au sous-sol (CDI/CDD/Alternant) ou casier gris étage (vacataire).",
    stakeholder: "LOGISTIQUE",
    milestone: "J-1",
    priority: "normale",
  },
  {
    title: "Dotation tenues de travail à la taille",
    description: "Préparer les tuniques, pantalons et EPI (sauf vacataires qui apportent leur tenue).",
    stakeholder: "LOGISTIQUE",
    milestone: "J-1",
    priority: "normale",
    when: (r, c) => NEEDS_UNIFORM_ROLES.has(r) && c !== "Vacataire",
  },
  {
    title: "Remise des clés / accès zones spécifiques",
    description: "Clés infirmerie/pharmacie, bureaux, réserves logistiques ou salles de rééducation selon poste.",
    stakeholder: "LOGISTIQUE",
    milestone: "J0",
    priority: "normale",
  },
  {
    title: "Présentation circuits linge propre/sale, repas & déchets",
    description: "Montrer les salles x52 (sale), x57.2 (propre), offices cuisine et consignes DASRI/HACCP.",
    stakeholder: "LOGISTIQUE",
    milestone: "J+7",
    priority: "normale",
    when: (r) => ["as-aes-amp", "ide", "asr", "asl", "gouvernante"].includes(r),
  },

  // ADMIN
  {
    title: "Inscription registre du personnel & annuaire interne",
    description: "Mettre à jour les listes internes, contacts et affichage unités.",
    stakeholder: "ADMIN",
    milestone: "J0",
    priority: "normale",
  },
  {
    title: "Ajout aux listes Outlook & partage de calendrier",
    description: "Configurer le niveau Relecteur / Tous les détails selon le guide pratique Outlook.",
    stakeholder: "ADMIN",
    milestone: "J0",
    priority: "normale",
    when: (r) => NEEDS_LAPTOP_ROLES.has(r),
  },
  {
    title: "Information commande de repas (mercredi N-1)",
    description: "Inscrire au circuit repas CDI ou rappeler le fonctionnement autonome pour les vacataires.",
    stakeholder: "ADMIN",
    milestone: "J0",
    priority: "normale",
  },
  {
    title: "Collecte diplômes & numéro RPPS / ADELI",
    description: "Vérifier l'original du diplôme et archiver l'inscription à l'ordre / RPPS.",
    stakeholder: "ADMIN",
    milestone: "J-1",
    priority: "haute",
    when: (r) => HEALTH_PRO_ROLES.has(r),
  },

  // QUALITE
  {
    title: "Sensibilisation Ageval & déclaration FEI / EIG",
    description: "Expliquer quand et comment déclarer un événement indésirable et la réunion FEI hebdomadaire.",
    stakeholder: "QUALITE",
    milestone: "J+7",
    priority: "normale",
  },
  {
    title: "Protocoles urgences, incendie & issues de secours",
    description: "Vérifier la connaissance des points de rassemblement, extincteurs et procédures d'urgence.",
    stakeholder: "QUALITE",
    milestone: "J0",
    priority: "haute",
  },
  {
    title: "Revue Classeur de survie IDE & circuit du médicament",
    description: "Vérifier protocoles d'hospitalisation, prescriptions anticipées et mode dégradé papier.",
    stakeholder: "QUALITE",
    milestone: "J0",
    priority: "haute",
    when: (r) => r === "ide" || r === "idec" || r === "medecin",
  },
  {
    title: "Rappel Charte bientraitance, polyhandicap & RGPD",
    description: "Sécurité des données usagers, respect de la dignité et signalement de toute maltraitance.",
    stakeholder: "QUALITE",
    milestone: "J+7",
    priority: "normale",
  },
];

export function buildTasksForArrival(
  jobRoleId: string,
  contractType: ContractType,
  startDate: string
): Omit<OnboardingTask, "id" | "caseId">[] {
  return BASE_BLUEPRINTS.filter((bp) => (bp.when ? bp.when(jobRoleId, contractType) : true)).map(
    (bp, idx) => ({
      title: bp.title,
      description: bp.description,
      stakeholder: bp.stakeholder,
      milestone: bp.milestone,
      dueDate: addDaysISO(startDate, MILESTONE_OFFSETS[bp.milestone]),
      status: "todo",
      priority: bp.priority,
      note: "",
      sortOrder: idx + 1,
    })
  );
}

// Fictional demo arrivals displayed before sign-in (or seeded optionally by admin).
export function buildDemoData(): {
  cases: OnboardingCase[];
  tasksByCase: Record<string, OnboardingTask[]>;
  newcomerTasksByCase: Record<string, NewcomerTask[]>;
  appointmentsByCase: Record<string, OnboardingAppointment[]>;
  quizzesByCase: Record<string, CaseQuiz[]>;
} {
  const demoSpecs: Array<{
    id: string;
    fullName: string;
    jobRoleId: string;
    jobRoleTitle: string;
    unit: OnboardingCase["unit"];
    contractType: ContractType;
    startDate: string;
    tutorName: string;
    managerName: string;
    notes: string;
    doneCount: number;
    inProgressCount: number;
    blockedIndex?: number;
    newcomerDoneCount: number;
    mealCompanions: string;
  }> = [
    {
      id: "demo-case-1",
      fullName: "Camille M. (Démo)",
      jobRoleId: "ide",
      jobRoleTitle: "Infirmier·ère Diplômé·e d'État (IDE)",
      unit: "MAS Unité 1",
      contractType: "CDI",
      startDate: "2027-01-05",
      tutorName: "IDE Référent U1",
      managerName: "IDEC MAS",
      notes: "Doublure prévue sur les 3 premiers jours matin (7h–18h).",
      doneCount: 11,
      inProgressCount: 4,
      blockedIndex: 7,
      newcomerDoneCount: 3,
      mealCompanions: "IDEC MAS & l'équipe soignante U1",
    },
    {
      id: "demo-case-2",
      fullName: "Sofiane K. (Démo)",
      jobRoleId: "as-aes-amp",
      jobRoleTitle: "Aide-Soignant·e / AES / AMP",
      unit: "MAS Unité 2",
      contractType: "CDD",
      startDate: "2027-01-12",
      tutorName: "AS Référent U2",
      managerName: "Cheffe de service MAS",
      notes: "Remplacement congé longue durée — taille tenue M.",
      doneCount: 6,
      inProgressCount: 3,
      newcomerDoneCount: 1,
      mealCompanions: "AS Référent U2 & équipe U2",
    },
    {
      id: "demo-case-3",
      fullName: "Léa B. (Démo)",
      jobRoleId: "ergotherapeute",
      jobRoleTitle: "Ergothérapeute",
      unit: "Transversal / Direction",
      contractType: "CDI",
      startDate: "2027-01-18",
      tutorName: "Coordo Rééducation",
      managerName: "Responsable MAS",
      notes: "Priorité installation fauteuils U1/U3 et suivi matériel.",
      doneCount: 4,
      inProgressCount: 2,
      newcomerDoneCount: 0,
      mealCompanions: "Équipe Rééducation (ergo, psychomot, kiné)",
    },
  ];

  const cases: OnboardingCase[] = [];
  const tasksByCase: Record<string, OnboardingTask[]> = {};
  const newcomerTasksByCase: Record<string, NewcomerTask[]> = {};
  const appointmentsByCase: Record<string, OnboardingAppointment[]> = {};
  const quizzesByCase: Record<string, CaseQuiz[]> = {};

  for (const spec of demoSpecs) {
    const rawTasks = buildTasksForArrival(spec.jobRoleId, spec.contractType, spec.startDate);
    const mappedTasks: OnboardingTask[] = rawTasks.map((t, index) => {
      let status: OnboardingTask["status"] = "todo";
      let note = "";
      if (index < spec.doneCount) {
        status = "done";
      } else if (spec.blockedIndex !== undefined && index === spec.blockedIndex) {
        status = "blocked";
        note = "En attente validation DSI (réception PC portable prévue lundi).";
      } else if (index < spec.doneCount + spec.inProgressCount) {
        status = "in_progress";
      }
      return {
        ...t,
        id: `${spec.id}-t-${index + 1}`,
        caseId: spec.id,
        status,
        note,
      };
    });

    const rawNewcomerTasks = buildNewcomerTasksForArrival(
      spec.jobRoleId,
      spec.contractType,
      spec.startDate,
      spec.managerName
    );
    const mappedNewcomerTasks: NewcomerTask[] = rawNewcomerTasks.map((nt, idx) => ({
      ...nt,
      id: `${spec.id}-nt-${idx + 1}`,
      caseId: spec.id,
      completed: idx < spec.newcomerDoneCount,
    }));

    const rawAppts = buildDefaultAppointments(spec.startDate, spec.managerName, spec.tutorName);
    const mappedAppts: OnboardingAppointment[] = rawAppts.map((a, idx) => ({
      ...a,
      id: `${spec.id}-appt-${idx + 1}`,
      caseId: spec.id,
      status: idx === 0 && spec.newcomerDoneCount >= 2 ? "confirmed" : "scheduled",
    }));

    const welcomeInfo = buildDefaultWelcomeInfo(spec.managerName, spec.tutorName, spec.unit);
    welcomeInfo.mealCompanions = spec.mealCompanions;

    const doneTasks = mappedTasks.filter((t) => t.status === "done").length;
    const blockedTasks = mappedTasks.filter((t) => t.status === "blocked").length;
    const newcomerDoneTasks = mappedNewcomerTasks.filter((t) => t.completed).length;

    cases.push({
      id: spec.id,
      fullName: spec.fullName,
      jobRoleId: spec.jobRoleId,
      jobRoleTitle: spec.jobRoleTitle,
      unit: spec.unit,
      contractType: spec.contractType,
      startDate: spec.startDate,
      tutorName: spec.tutorName,
      managerName: spec.managerName,
      managerUid: "demo",
      candidateEmail: "",
      linkedUid: "",
      welcomeInfo,
      enabledModules: { ...DEFAULT_NEWCOMER_MODULES },
      status: "active",
      notes: spec.notes,
      totalTasks: mappedTasks.length,
      doneTasks,
      blockedTasks,
      newcomerTotalTasks: mappedNewcomerTasks.length,
      newcomerDoneTasks,
      createdByUid: "demo",
    });

    tasksByCase[spec.id] = mappedTasks;
    newcomerTasksByCase[spec.id] = mappedNewcomerTasks;
    appointmentsByCase[spec.id] = mappedAppts;
    quizzesByCase[spec.id] = buildDefaultCaseQuizzes().map((q, idx) => ({
      ...q,
      id: `${spec.id}-quiz-${idx + 1}`,
      caseId: spec.id,
    }));
  }

  return { cases, tasksByCase, newcomerTasksByCase, appointmentsByCase, quizzesByCase };
}
