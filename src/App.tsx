import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import type { User } from "firebase/auth";
import { AppShell } from "./components/AppShell";
import { GlobalSearchSheet } from "./components/GlobalSearchSheet";
import { RoleDetailSheet } from "./components/RoleDetailSheet";
import { NewArrivalSheet, type CreateCaseOptions, type CreateCaseResult } from "./components/NewArrivalSheet";
import { CaseDetailSheet } from "./components/CaseDetailSheet";
import { AddDocumentSheet } from "./components/AddDocumentSheet";
import { DocumentPreviewSheet } from "./components/DocumentPreviewSheet";
import { HomePage } from "./pages/HomePage";
import { NewcomerPage } from "./pages/NewcomerPage";
import { RolesPage } from "./pages/RolesPage";
import { ToolkitPage } from "./pages/ToolkitPage";
import { BdpmPanel } from "./components/BdpmPanel";
import { DocumentsPage } from "./pages/DocumentsPage";
import { TrackerPage } from "./pages/TrackerPage";
import { AccountPage } from "./pages/AccountPage";
import { JOB_ROLES } from "./data/roles";
import { DEFAULT_DOCUMENTS } from "./data/defaultDocuments";
import {
  DEFAULT_NEWCOMER_MODULES,
  buildDefaultAppointments,
  buildDefaultCaseQuizzes,
  buildDemoData,
  buildNewcomerTasksForArrival,
  buildTasksForArrival,
} from "./data/onboardingTemplates";
import {
  ensureUserProfile,
  provisionNewcomerAccount,
  sendNewcomerPasswordReset,
  subscribeToAuth,
} from "./services/authService";
import {
  addAppointment,
  addCustomTask,
  addNewcomerTask,
  createDocument,
  createOnboardingCaseWithTasks,
  deleteAppointment,
  deleteCaseQuiz,
  deleteDocument,
  deleteNewcomerTask,
  deleteOnboardingCaseWithTasks,
  deleteTask,
  fetchDocumentFileDataUrl,
  resetCaseQuizzesToDefault,
  saveQuizScores,
  saveUserProgress,
  seedDefaultContactsIfEmpty,
  seedDefaultDocumentsIfEmpty,
  seedDemoCasesIfEmpty,
  subscribeAllUsers,
  subscribeAppointments,
  subscribeCaseQuizzes,
  subscribeCaseTasks,
  subscribeContacts,
  subscribeDocuments,
  subscribeMyOnboardingCases,
  subscribeNewcomerTasks,
  subscribeOnboardingCases,
  subscribeUserProfile,
  subscribeUserProgress,
  toggleNewcomerTask,
  updateAppointmentStatus,
  updateDocument,
  updateOnboardingCase,
  updateOwnJobRole,
  updateTaskStatusAndNote,
  updateUserAccessRole,
  upsertCaseQuiz,
  type CreateCaseInput,
  type CreateDocumentInput,
} from "./services/firestoreService";
import type {
  AccessRole,
  AppointmentStatus,
  CaseQuiz,
  MasContact,
  MasDocument,
  MilestoneKey,
  NavTab,
  NewcomerTask,
  NewcomerTaskCategory,
  OnboardingAppointment,
  OnboardingCase,
  OnboardingTask,
  QuizResultMap,
  StakeholderKey,
  TaskStatus,
  UserProfile,
} from "./types/models";

const LOCAL_CHECKS_KEY = "mas-accueil-checks-v1";
const LOCAL_ROLE_KEY = "mas-accueil-role-v1";
const LOCAL_THEME_KEY = "mas-accueil-theme-v1";
const LOCAL_QUIZ_KEY = "mas-accueil-quiz-v1";

function readLocalChecks(): string[] {
  try {
    const raw = localStorage.getItem(LOCAL_CHECKS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readLocalQuizScores(): QuizResultMap {
  try {
    const raw = localStorage.getItem(LOCAL_QUIZ_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? (parsed as QuizResultMap) : {};
  } catch {
    return {};
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>("accueil");
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    try {
      const saved = localStorage.getItem(LOCAL_THEME_KEY);
      if (saved === "light" || saved === "dark") return saved;
    } catch {
      /* ignore */
    }
    return "light";
  });

  // Auth & Profile state
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);

  // Local / Progress state
  const [selectedRoleId, setSelectedRoleId] = useState<string>(() => {
    try {
      return localStorage.getItem(LOCAL_ROLE_KEY) || "as-aes-amp";
    } catch {
      return "as-aes-amp";
    }
  });
  const [checkedItems, setCheckedItems] = useState<string[]>(readLocalChecks);
  const [quizScores, setQuizScores] = useState<QuizResultMap>(readLocalQuizScores);

  // Contacts state
  const [contacts, setContacts] = useState<MasContact[]>([]);

  // Documents state (demo + live)
  const [demoDocs, setDemoDocs] = useState<MasDocument[]>(() =>
    DEFAULT_DOCUMENTS.map((d, i) => ({
      ...d,
      id: `demo-doc-${i + 1}`,
      createdByUid: "demo",
    }))
  );
  const [demoDocFiles, setDemoDocFiles] = useState<Record<string, string>>({});
  const [liveDocs, setLiveDocs] = useState<MasDocument[]>([]);
  const [addDocOpen, setAddDocOpen] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<MasDocument | null>(null);
  const [previewFileDataUrl, setPreviewFileDataUrl] = useState<string | null>(null);
  const [loadingPreviewFile, setLoadingPreviewFile] = useState(false);

  // Demo state (used when signed out)
  const initialDemo = useMemo(() => buildDemoData(), []);
  const [demoCases, setDemoCases] = useState<OnboardingCase[]>(initialDemo.cases);
  const [demoTasksByCase, setDemoTasksByCase] = useState<Record<string, OnboardingTask[]>>(
    initialDemo.tasksByCase
  );
  const [demoNewcomerTasksByCase, setDemoNewcomerTasksByCase] = useState<Record<string, NewcomerTask[]>>(
    initialDemo.newcomerTasksByCase
  );
  const [demoAppointmentsByCase, setDemoAppointmentsByCase] = useState<Record<string, OnboardingAppointment[]>>(
    initialDemo.appointmentsByCase
  );
  const [demoQuizzesByCase, setDemoQuizzesByCase] = useState<Record<string, CaseQuiz[]>>(
    initialDemo.quizzesByCase
  );

  // Live Firestore state
  const [liveCases, setLiveCases] = useState<OnboardingCase[]>([]);
  const [liveTasksByCase, setLiveTasksByCase] = useState<Record<string, OnboardingTask[]>>({});
  const [liveNewcomerTasksByCase, setLiveNewcomerTasksByCase] = useState<Record<string, NewcomerTask[]>>({});
  const [liveAppointmentsByCase, setLiveAppointmentsByCase] = useState<Record<string, OnboardingAppointment[]>>({});
  const [liveQuizzesByCase, setLiveQuizzesByCase] = useState<Record<string, CaseQuiz[]>>({});

  // Sheets & UI state
  const [searchOpen, setSearchOpen] = useState(false);
  const [openRoleId, setOpenRoleId] = useState<string | null>(null);
  const [openCaseId, setOpenCaseId] = useState<string | null>(null);
  const [selectedNewcomerCaseId, setSelectedNewcomerCaseId] = useState<string | null>(null);
  const [newArrivalOpen, setNewArrivalOpen] = useState(false);
  const [newArrivalDefaultRole, setNewArrivalDefaultRole] = useState<string>("as-aes-amp");
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number>(0);

  const showToast = (msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem(LOCAL_THEME_KEY, theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = subscribeToAuth((user) => {
      setAuthUser(user);
      if (!user) {
        setUserProfile(null);
        setAllUsers([]);
        setLiveCases([]);
        setLiveTasksByCase({});
        setLiveNewcomerTasksByCase({});
        setLiveAppointmentsByCase({});
        setLiveQuizzesByCase({});
        setLiveDocs([]);
        setContacts([]);
        return;
      }
      void ensureUserProfile(user).catch(() => {
        showToast("Impossible de charger le profil Firestore.");
      });
    });
    return unsub;
  }, []);

  // Profile, progress, contacts, and documents subscriptions when authenticated
  useEffect(() => {
    if (!authUser) return;
    const unsubProfile = subscribeUserProfile(authUser.uid, (profile) => {
      setUserProfile(profile);
      if (profile?.jobRoleId) {
        setSelectedRoleId(profile.jobRoleId);
      }
    });
    const unsubProgress = subscribeUserProgress(authUser.uid, (progress) => {
      if (progress?.checkedItems) {
        setCheckedItems(progress.checkedItems);
      }
      if (progress?.quizScores) {
        setQuizScores(progress.quizScores);
      }
    });
    const unsubContacts = subscribeContacts(setContacts);
    const unsubDocs = subscribeDocuments(setLiveDocs);
    return () => {
      unsubProfile();
      unsubProgress();
      unsubContacts();
      unsubDocs();
    };
  }, [authUser]);

  const isStaff =
    userProfile?.accessRole === "intervenant" ||
    userProfile?.accessRole === "cadre" ||
    userProfile?.accessRole === "admin";
  const isCadreOrAdmin =
    userProfile?.accessRole === "cadre" || userProfile?.accessRole === "admin";
  const isAdmin = userProfile?.accessRole === "admin";

  // Strict role-based navigation: newcomers (and signed-out default) only see 5 tabs.
  const canSeeAdminTabs = isCadreOrAdmin;
  const canSeeTracker = isStaff;
  const allowedTabs = useMemo<NavTab[]>(() => {
    if (isCadreOrAdmin) {
      return ["accueil", "parcours", "metiers", "outils", "bdpm", "documents", "suivi", "compte"];
    }
    if (userProfile?.accessRole === "intervenant") {
      return ["accueil", "parcours", "outils", "documents", "suivi", "compte"];
    }
    return ["accueil", "parcours", "outils", "documents", "compte"];
  }, [isCadreOrAdmin, userProfile?.accessRole]);

  useEffect(() => {
    if (!allowedTabs.includes(activeTab)) {
      setActiveTab("accueil");
    }
  }, [allowedTabs, activeTab]);

  // Onboarding cases subscription: ALL for staff, OWN (linkedUid / verified email) for newcomers
  useEffect(() => {
    if (!authUser) {
      setLiveCases([]);
      return;
    }
    if (isStaff) {
      return subscribeOnboardingCases(setLiveCases, () => {
        showToast("Droits insuffisants pour lire les dossiers.");
      });
    }
    return subscribeMyOnboardingCases(
      authUser.uid,
      authUser.email || "",
      authUser.emailVerified,
      setLiveCases
    );
  }, [authUser, isStaff]);

  // Subcollections (tasks, newcomer_tasks, appointments) for visible live cases
  useEffect(() => {
    if (!authUser || liveCases.length === 0) {
      setLiveTasksByCase({});
      setLiveNewcomerTasksByCase({});
      setLiveAppointmentsByCase({});
      setLiveQuizzesByCase({});
      return;
    }
    const unsubs: Array<() => void> = [];
    for (const c of liveCases) {
      unsubs.push(
        subscribeCaseTasks(c.id, (tasks) => {
          setLiveTasksByCase((prev) => ({ ...prev, [c.id]: tasks }));
        })
      );
      unsubs.push(
        subscribeNewcomerTasks(c.id, (nt) => {
          setLiveNewcomerTasksByCase((prev) => ({ ...prev, [c.id]: nt }));
        })
      );
      unsubs.push(
        subscribeAppointments(c.id, (appts) => {
          setLiveAppointmentsByCase((prev) => ({ ...prev, [c.id]: appts }));
        })
      );
      unsubs.push(
        subscribeCaseQuizzes(c.id, (quizzes) => {
          setLiveQuizzesByCase((prev) => ({ ...prev, [c.id]: quizzes }));
        })
      );
    }
    return () => unsubs.forEach((u) => u());
  }, [authUser, liveCases]);

  // Admin users list subscription
  useEffect(() => {
    if (!authUser || !isAdmin) {
      setAllUsers([]);
      return;
    }
    return subscribeAllUsers(setAllUsers);
  }, [authUser, isAdmin]);

  // Decide data sources
  const useLiveTracker = Boolean(authUser && isStaff);
  const useLiveNewcomer = Boolean(authUser);
  const useLiveDocs = Boolean(authUser);

  const cases = useLiveNewcomer ? liveCases : demoCases;
  const tasksByCase = useLiveNewcomer ? liveTasksByCase : demoTasksByCase;
  const newcomerTasksByCase = useLiveNewcomer ? liveNewcomerTasksByCase : demoNewcomerTasksByCase;
  const appointmentsByCase = useLiveNewcomer ? liveAppointmentsByCase : demoAppointmentsByCase;
  const quizzesByCase = useLiveNewcomer ? liveQuizzesByCase : demoQuizzesByCase;
  const documents = useLiveDocs ? liveDocs : demoDocs;

  const canCreateCase = useLiveTracker ? isCadreOrAdmin : !authUser;
  const canManageDocs = useLiveDocs ? isCadreOrAdmin : true;

  const canUpdateTask = (task: OnboardingTask): boolean => {
    if (!useLiveTracker) return !authUser;
    if (isCadreOrAdmin) return true;
    if (
      userProfile?.accessRole === "intervenant" &&
      userProfile.intervenantDepartment === task.stakeholder
    ) {
      return true;
    }
    return false;
  };

  const handleSelectRoleId = (id: string) => {
    setSelectedRoleId(id);
    try {
      localStorage.setItem(LOCAL_ROLE_KEY, id);
    } catch {
      /* ignore */
    }
    if (authUser) {
      void updateOwnJobRole(authUser.uid, id).catch(() => {});
    }
  };

  const handleToggleCheck = (itemId: string) => {
    setCheckedItems((prev) => {
      const next = prev.includes(itemId)
        ? prev.filter((id) => id !== itemId)
        : [...prev, itemId];
      try {
        localStorage.setItem(LOCAL_CHECKS_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      if (authUser) {
        void saveUserProgress(authUser.uid, selectedRoleId, next).catch(() => {
          showToast("Sauvegarde cloud impossible pour le moment.");
        });
      }
      return next;
    });
  };

  const handleSaveQuizScore = (quizId: string, score: number, total: number) => {
    const pct = total ? Math.round((score / total) * 100) : 0;
    setQuizScores((prev) => {
      const prevBest = prev[quizId]?.bestPct ?? 0;
      const next: QuizResultMap = {
        ...prev,
        [quizId]: {
          score,
          total,
          bestPct: Math.max(prevBest, pct),
        },
      };
      try {
        localStorage.setItem(LOCAL_QUIZ_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      if (authUser) {
        void saveQuizScores(authUser.uid, selectedRoleId, checkedItems, next).catch(() => {});
      }
      return next;
    });
  };

  // Document handlers
  const handleCreateDoc = async (input: CreateDocumentInput, fileDataUrl?: string) => {
    if (useLiveDocs && authUser) {
      await createDocument(input, authUser.uid, fileDataUrl);
      showToast("Document publié dans Firestore.");
      return;
    }
    const localId = `demo-doc-${Date.now()}`;
    setDemoDocs((prev) => [{ ...input, id: localId, createdByUid: "demo" }, ...prev]);
    if (fileDataUrl) {
      setDemoDocFiles((prev) => ({ ...prev, [localId]: fileDataUrl }));
    }
    showToast("Document ajouté en aperçu local.");
  };

  const handleOpenDoc = (docItem: MasDocument) => {
    setPreviewDoc(docItem);
    setPreviewFileDataUrl(null);
    if (docItem.kind === "file") {
      if (useLiveDocs) {
        setLoadingPreviewFile(true);
        void fetchDocumentFileDataUrl(docItem.id)
          .then((url) => setPreviewFileDataUrl(url))
          .catch(() => showToast("Impossible de charger ce fichier."))
          .finally(() => setLoadingPreviewFile(false));
      } else {
        setPreviewFileDataUrl(demoDocFiles[docItem.id] || null);
      }
    }
  };

  const handleToggleDocPin = async (docItem: MasDocument) => {
    if (useLiveDocs) {
      await updateDocument(docItem.id, { pinned: !docItem.pinned });
      showToast(docItem.pinned ? "Document désépinglé." : "Document épinglé.");
      return;
    }
    setDemoDocs((prev) => prev.map((d) => (d.id === docItem.id ? { ...d, pinned: !d.pinned } : d)));
  };

  const handleDeleteDoc = async (docItem: MasDocument) => {
    if (useLiveDocs) {
      await deleteDocument(docItem.id, docItem.kind === "file");
      showToast("Document supprimé.");
      return;
    }
    setDemoDocs((prev) => prev.filter((d) => d.id !== docItem.id));
    showToast("Document retiré (aperçu).");
  };

  const handleSeedDocs = async () => {
    if (!authUser) return;
    const count = await seedDefaultDocumentsIfEmpty(
      authUser.uid,
      userProfile?.displayName || "Direction MAS"
    );
    showToast(count > 0 ? `${count} documents modèles ajoutés.` : "Des documents existent déjà.");
  };

  // Onboarding case handlers
  const handleCreateCase = async (
    input: CreateCaseInput,
    options?: CreateCaseOptions
  ): Promise<CreateCaseResult> => {
    const generated = buildTasksForArrival(input.jobRoleId, input.contractType, input.startDate);
    const newcomerGenerated = buildNewcomerTasksForArrival(
      input.jobRoleId,
      input.contractType,
      input.startDate,
      input.managerName || "Direction MAS"
    );
    const defaultAppts = buildDefaultAppointments(
      input.startDate,
      input.managerName || "Cadre d'accueil",
      input.tutorName || "Tuteur·rice"
    );
    const selectedQuizzes = input.quizzes ?? buildDefaultCaseQuizzes();

    if (useLiveTracker && authUser) {
      let provisioned: { email: string; password: string } | undefined;
      let linkedUid = "";
      if (options?.createAccount && input.candidateEmail && options.tempPassword) {
        const created = await provisionNewcomerAccount({
          email: input.candidateEmail,
          password: options.tempPassword,
          displayName: input.fullName,
          jobRoleId: input.jobRoleId,
        });
        linkedUid = created.uid;
        provisioned = { email: created.email, password: options.tempPassword };
      }

      const newId = await createOnboardingCaseWithTasks(
        {
          ...input,
          linkedUid,
          enabledModules: input.enabledModules || { ...DEFAULT_NEWCOMER_MODULES },
        },
        generated,
        authUser.uid,
        newcomerGenerated,
        defaultAppts,
        selectedQuizzes
      );
      setOpenCaseId(newId);
      setActiveTab("suivi");
      showToast(
        provisioned
          ? `Espace créé avec identifiants pour ${provisioned.email} !`
          : `Dossier créé (${generated.length} tâches + ${newcomerGenerated.length} missions).`
      );
      return { caseId: newId, provisioned };
    }

    const caseId = `demo-${Date.now()}`;
    const mappedTasks: OnboardingTask[] = generated.map((t, idx) => ({ ...t, id: `${caseId}-t-${idx + 1}`, caseId }));
    const mappedNewcomer: NewcomerTask[] = newcomerGenerated.map((nt, idx) => ({ ...nt, id: `${caseId}-nt-${idx + 1}`, caseId }));
    const mappedAppts: OnboardingAppointment[] = defaultAppts.map((a, idx) => ({ ...a, id: `${caseId}-a-${idx + 1}`, caseId }));
    const mappedQuizzes: CaseQuiz[] = selectedQuizzes.map((q, idx) => ({ ...q, id: `${caseId}-q-${idx + 1}`, caseId }));
    const newCase: OnboardingCase = {
      id: caseId,
      fullName: input.fullName,
      candidateEmail: input.candidateEmail || "",
      linkedUid: "",
      welcomeInfo: input.welcomeInfo,
      enabledModules: input.enabledModules || { ...DEFAULT_NEWCOMER_MODULES },
      jobRoleId: input.jobRoleId,
      jobRoleTitle: input.jobRoleTitle,
      unit: input.unit,
      contractType: input.contractType,
      startDate: input.startDate,
      tutorName: input.tutorName,
      managerName: input.managerName,
      managerUid: "demo",
      status: "active",
      notes: input.notes,
      totalTasks: mappedTasks.length,
      doneTasks: 0,
      blockedTasks: 0,
      newcomerTotalTasks: mappedNewcomer.length,
      newcomerDoneTasks: 0,
      createdByUid: "demo",
    };
    setDemoCases((prev) => [...prev, newCase]);
    setDemoTasksByCase((prev) => ({ ...prev, [caseId]: mappedTasks }));
    setDemoNewcomerTasksByCase((prev) => ({ ...prev, [caseId]: mappedNewcomer }));
    setDemoAppointmentsByCase((prev) => ({ ...prev, [caseId]: mappedAppts }));
    setDemoQuizzesByCase((prev) => ({ ...prev, [caseId]: mappedQuizzes }));
    setOpenCaseId(caseId);
    setActiveTab("suivi");
    showToast(`Aperçu créé en local (${generated.length} tâches + ${mappedQuizzes.length} quiz).`);
    return {
      caseId,
      provisioned:
        options?.createAccount && input.candidateEmail && options.tempPassword
          ? { email: input.candidateEmail, password: options.tempPassword }
          : undefined,
    };
  };

  const handleUpdateCase = async (
    caseId: string,
    patch: Partial<
      Pick<
        OnboardingCase,
        "candidateEmail" | "welcomeInfo" | "tutorName" | "managerName" | "enabledModules"
      >
    >
  ) => {
    if (useLiveTracker) {
      await updateOnboardingCase(caseId, patch);
      showToast(
        patch.enabledModules ? "Modules de l'espace mis à jour." : "Informations d'accueil enregistrées."
      );
      return;
    }
    setDemoCases((prev) => prev.map((c) => (c.id === caseId ? { ...c, ...patch } : c)));
    showToast("Informations mises à jour (aperçu).");
  };

  // Case Quiz handlers
  const handleUpsertCaseQuiz = async (
    caseId: string,
    quiz: Omit<CaseQuiz, "id" | "caseId" | "updatedAt">,
    quizId?: string
  ) => {
    if (useLiveTracker) {
      await upsertCaseQuiz(caseId, quiz, quizId);
      showToast("Quiz enregistré.");
      return;
    }
    const targetId = quizId || `${caseId}-q-${Date.now()}`;
    setDemoQuizzesByCase((prev) => {
      const list = prev[caseId] || [];
      const exists = list.some((q) => q.id === targetId);
      const nextItem: CaseQuiz = { ...quiz, id: targetId, caseId };
      return {
        ...prev,
        [caseId]: exists ? list.map((q) => (q.id === targetId ? nextItem : q)) : [...list, nextItem],
      };
    });
    showToast("Quiz enregistré (aperçu).");
  };

  const handleDeleteCaseQuiz = async (caseId: string, quizId: string) => {
    if (useLiveTracker) {
      await deleteCaseQuiz(caseId, quizId);
      showToast("Quiz supprimé.");
      return;
    }
    setDemoQuizzesByCase((prev) => ({
      ...prev,
      [caseId]: (prev[caseId] || []).filter((q) => q.id !== quizId),
    }));
  };

  const handleResetCaseQuizzes = async (caseId: string) => {
    if (useLiveTracker) {
      await resetCaseQuizzesToDefault(caseId);
      showToast("Quiz réinitialisés avec les modèles MAS.");
      return;
    }
    setDemoQuizzesByCase((prev) => ({
      ...prev,
      [caseId]: buildDefaultCaseQuizzes().map((q, idx) => ({
        ...q,
        id: `${caseId}-q-reset-${idx + 1}`,
        caseId,
      })),
    }));
    showToast("Quiz réinitialisés (aperçu).");
  };

  // Account provisioning & password reset handlers
  const handleProvisionNewcomerAccess = async (
    caseId: string,
    email: string,
    password: string
  ): Promise<{ uid: string; email: string; password: string }> => {
    const targetCase = cases.find((c) => c.id === caseId);
    if (!useLiveTracker) {
      setDemoCases((prev) =>
        prev.map((c) =>
          c.id === caseId ? { ...c, candidateEmail: email, linkedUid: "demo-uid" } : c
        )
      );
      showToast("Mode aperçu : connectez-vous en Admin pour créer le vrai compte.");
      return { uid: "demo-uid", email, password };
    }
    const created = await provisionNewcomerAccount({
      email,
      password,
      displayName: targetCase?.fullName || email.split("@")[0] || "Nouvel arrivant",
      jobRoleId: targetCase?.jobRoleId || "as-aes-amp",
    });
    await updateOnboardingCase(caseId, {
      candidateEmail: created.email,
      linkedUid: created.uid,
    });
    showToast(`Compte créé et relié pour ${created.email} !`);
    return { uid: created.uid, email: created.email, password };
  };

  const handleSendPasswordReset = async (email: string) => {
    await sendNewcomerPasswordReset(email);
    showToast(`Email de réinitialisation envoyé à ${email}.`);
  };

  const handleUpdateTask = async (
    caseId: string,
    taskId: string,
    patch: { status?: TaskStatus; note?: string }
  ) => {
    if (useLiveTracker && authUser) {
      await updateTaskStatusAndNote(caseId, taskId, patch, authUser.uid);
      showToast("Tâche mise à jour.");
      return;
    }

    setDemoTasksByCase((prev) => {
      const updated = (prev[caseId] || []).map((t) => (t.id === taskId ? { ...t, ...patch } : t));
      const doneTasks = updated.filter((t) => t.status === "done").length;
      const blockedTasks = updated.filter((t) => t.status === "blocked").length;
      setDemoCases((prevCases) =>
        prevCases.map((c) =>
          c.id === caseId ? { ...c, totalTasks: updated.length, doneTasks, blockedTasks } : c
        )
      );
      return { ...prev, [caseId]: updated };
    });
  };

  const handleAddCustomTask = async (
    caseId: string,
    input: {
      title: string;
      description: string;
      stakeholder: StakeholderKey;
      milestone: MilestoneKey;
      dueDate: string;
      priority: "normale" | "haute";
      sortOrder: number;
    }
  ) => {
    if (useLiveTracker && authUser) {
      await addCustomTask(caseId, input, authUser.uid);
      showToast("Tâche ajoutée.");
      return;
    }
    const newTask: OnboardingTask = {
      ...input,
      id: `${caseId}-custom-${Date.now()}`,
      caseId,
      status: "todo",
      note: "",
    };
    setDemoTasksByCase((prev) => {
      const updated = [...(prev[caseId] || []), newTask];
      setDemoCases((prevCases) =>
        prevCases.map((c) => (c.id === caseId ? { ...c, totalTasks: updated.length } : c))
      );
      return { ...prev, [caseId]: updated };
    });
    showToast("Tâche ajoutée (aperçu).");
  };

  const handleDeleteTask = async (caseId: string, taskId: string) => {
    if (useLiveTracker) {
      await deleteTask(caseId, taskId);
      showToast("Tâche supprimée.");
      return;
    }
    setDemoTasksByCase((prev) => {
      const updated = (prev[caseId] || []).filter((t) => t.id !== taskId);
      const doneTasks = updated.filter((t) => t.status === "done").length;
      const blockedTasks = updated.filter((t) => t.status === "blocked").length;
      setDemoCases((prevCases) =>
        prevCases.map((c) =>
          c.id === caseId ? { ...c, totalTasks: updated.length, doneTasks, blockedTasks } : c
        )
      );
      return { ...prev, [caseId]: updated };
    });
  };

  // Newcomer mission handlers
  const handleAddNewcomerTask = async (
    caseId: string,
    input: {
      title: string;
      description: string;
      category: NewcomerTaskCategory;
      contactPerson: string;
      location: string;
      milestone: MilestoneKey;
      dueDate: string;
      assignedByName: string;
      sortOrder: number;
    }
  ) => {
    if (useLiveTracker && authUser) {
      await addNewcomerTask(caseId, input, authUser.uid);
      showToast("Mission transmise à l'accueilli.");
      return;
    }
    const newMission: NewcomerTask = {
      ...input,
      id: `${caseId}-nt-${Date.now()}`,
      caseId,
      completed: false,
      newcomerNote: "",
      updatedByUid: "demo",
    };
    setDemoNewcomerTasksByCase((prev) => {
      const updated = [...(prev[caseId] || []), newMission];
      setDemoCases((prevCases) =>
        prevCases.map((c) => (c.id === caseId ? { ...c, newcomerTotalTasks: updated.length } : c))
      );
      return { ...prev, [caseId]: updated };
    });
    showToast("Mission ajoutée (aperçu).");
  };

  const handleToggleNewcomerTask = async (
    caseId: string,
    taskId: string,
    patch: { completed?: boolean; newcomerNote?: string }
  ) => {
    const currentList = newcomerTasksByCase[caseId] || [];
    const computedDone = currentList.reduce((acc, m) => {
      const done = m.id === taskId && patch.completed !== undefined ? patch.completed : m.completed;
      return acc + (done ? 1 : 0);
    }, 0);

    if (useLiveNewcomer && authUser) {
      await toggleNewcomerTask(caseId, taskId, patch, authUser.uid, computedDone);
      if (patch.completed === true) showToast("Bravo, mission validée !");
      else if (patch.newcomerNote !== undefined) showToast("Retour transmis.");
      return;
    }

    setDemoNewcomerTasksByCase((prev) => {
      const updated = (prev[caseId] || []).map((m) => (m.id === taskId ? { ...m, ...patch } : m));
      const done = updated.filter((m) => m.completed).length;
      setDemoCases((prevCases) =>
        prevCases.map((c) =>
          c.id === caseId ? { ...c, newcomerTotalTasks: updated.length, newcomerDoneTasks: done } : c
        )
      );
      return { ...prev, [caseId]: updated };
    });
    if (patch.completed === true) showToast("Bravo, mission validée !");
  };

  const handleDeleteNewcomerTask = async (caseId: string, taskId: string) => {
    if (useLiveTracker) {
      await deleteNewcomerTask(caseId, taskId);
      showToast("Mission supprimée.");
      return;
    }
    setDemoNewcomerTasksByCase((prev) => {
      const updated = (prev[caseId] || []).filter((m) => m.id !== taskId);
      const done = updated.filter((m) => m.completed).length;
      setDemoCases((prevCases) =>
        prevCases.map((c) =>
          c.id === caseId ? { ...c, newcomerTotalTasks: updated.length, newcomerDoneTasks: done } : c
        )
      );
      return { ...prev, [caseId]: updated };
    });
  };

  // Appointment handlers
  const handleAddAppointment = async (
    caseId: string,
    input: {
      title: string;
      date: string;
      time: string;
      duration: string;
      location: string;
      withPerson: string;
      topic: string;
      linkedTaskTitle: string;
    }
  ) => {
    if (useLiveTracker && authUser) {
      await addAppointment(caseId, input, authUser.uid);
      showToast("Rendez-vous planifié et visible par l'accueilli.");
      return;
    }
    const appt: OnboardingAppointment = {
      ...input,
      id: `${caseId}-appt-${Date.now()}`,
      caseId,
      status: "scheduled",
      createdByUid: "demo",
    };
    setDemoAppointmentsByCase((prev) => ({
      ...prev,
      [caseId]: [...(prev[caseId] || []), appt].sort((a, b) => a.date.localeCompare(b.date)),
    }));
    showToast("Rendez-vous ajouté (aperçu).");
  };

  const handleUpdateAppointmentStatus = async (
    caseId: string,
    apptId: string,
    status: AppointmentStatus
  ) => {
    if (useLiveNewcomer) {
      await updateAppointmentStatus(caseId, apptId, status);
      showToast(status === "confirmed" ? "Présence confirmée !" : "Statut RDV mis à jour.");
      return;
    }
    setDemoAppointmentsByCase((prev) => ({
      ...prev,
      [caseId]: (prev[caseId] || []).map((a) => (a.id === apptId ? { ...a, status } : a)),
    }));
    if (status === "confirmed") showToast("Présence confirmée !");
  };

  const handleDeleteAppointment = async (caseId: string, apptId: string) => {
    if (useLiveTracker) {
      await deleteAppointment(caseId, apptId);
      showToast("Rendez-vous supprimé.");
      return;
    }
    setDemoAppointmentsByCase((prev) => ({
      ...prev,
      [caseId]: (prev[caseId] || []).filter((a) => a.id !== apptId),
    }));
  };

  const handleDeleteCase = async (caseId: string) => {
    if (useLiveTracker) {
      await deleteOnboardingCaseWithTasks(caseId);
      showToast("Dossier supprimé.");
      return;
    }
    setDemoCases((prev) => prev.filter((c) => c.id !== caseId));
    setDemoTasksByCase((prev) => {
      const copy = { ...prev };
      delete copy[caseId];
      return copy;
    });
    setDemoNewcomerTasksByCase((prev) => {
      const copy = { ...prev };
      delete copy[caseId];
      return copy;
    });
    setDemoAppointmentsByCase((prev) => {
      const copy = { ...prev };
      delete copy[caseId];
      return copy;
    });
    showToast("Dossier retiré (aperçu).");
  };

  const handleUpdateUserRole = async (
    uid: string,
    accessRole: AccessRole,
    dept: StakeholderKey | ""
  ) => {
    await updateUserAccessRole(uid, accessRole, dept);
    showToast("Droits mis à jour.");
  };

  const handleSeedContacts = async () => {
    const count = await seedDefaultContactsIfEmpty();
    showToast(count > 0 ? `${count} fonctions ajoutées à l'annuaire.` : "L'annuaire contient déjà des entrées.");
  };

  const handleSeedDemoCases = async () => {
    if (!authUser) return;
    const count = await seedDemoCasesIfEmpty(authUser.uid);
    showToast(count > 0 ? `${count} arrivées d'exemple chargées.` : "Des dossiers existent déjà.");
  };

  const openRole = JOB_ROLES.find((r) => r.id === openRoleId) || null;
  const openCase = cases.find((c) => c.id === openCaseId) || null;
  const primaryNewcomerCase =
    cases.find((c) => c.id === selectedNewcomerCaseId) ||
    cases.find((c) => c.status !== "archived") ||
    null;
  const showHome3DBackground = canSeeAdminTabs
    ? true
    : (primaryNewcomerCase?.enabledModules?.show3DBackground ?? true);

  return (
    <AppShell
      activeTab={activeTab}
      allowedTabs={allowedTabs}
      onSelectTab={setActiveTab}
      theme={theme}
      onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
      onOpenSearch={() => setSearchOpen(true)}
      isLiveSync={Boolean(authUser)}
      userProfile={userProfile}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ type: "spring", bounce: 0, duration: 0.28 }}
        >
          {activeTab === "accueil" && (
            <HomePage
              theme={theme}
              selectedRoleId={selectedRoleId}
              onSelectRoleId={handleSelectRoleId}
              checkedItems={checkedItems}
              cases={cases}
              primaryNewcomerCase={primaryNewcomerCase}
              documentsCount={documents.length}
              canSeeAdminTabs={canSeeAdminTabs}
              canSeeTracker={canSeeTracker}
              show3DBackground={showHome3DBackground}
              onOpenRole={(id) => setOpenRoleId(id)}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === "parcours" && (
            <NewcomerPage
              cases={cases}
              selectedCaseId={selectedNewcomerCaseId}
              onSelectCaseId={setSelectedNewcomerCaseId}
              showCaseSwitcher={!authUser || isStaff}
              isLiveSync={useLiveNewcomer}
              tasksByCase={tasksByCase}
              newcomerTasksByCase={newcomerTasksByCase}
              appointmentsByCase={appointmentsByCase}
              quizzesByCase={quizzesByCase}
              quizScores={quizScores}
              onSaveQuizScore={handleSaveQuizScore}
              onToggleNewcomerTask={handleToggleNewcomerTask}
              onConfirmAppointment={(caseId, apptId) =>
                handleUpdateAppointmentStatus(caseId, apptId, "confirmed")
              }
              onGoToAccount={() => setActiveTab("compte")}
            />
          )}

          {activeTab === "metiers" && canSeeAdminTabs && (
            <RolesPage
              checkedItems={checkedItems}
              onOpenRole={(id) => setOpenRoleId(id)}
            />
          )}

          {activeTab === "outils" && (
            <ToolkitPage contacts={contacts} isLiveSync={Boolean(authUser)} />
          )}

          {activeTab === "bdpm" && canSeeAdminTabs && <BdpmPanel />}

          {activeTab === "documents" && (
            <DocumentsPage
              documents={documents}
              selectedRoleId={selectedRoleId}
              isLiveSync={useLiveDocs}
              canManage={canManageDocs}
              onOpenAdd={() => setAddDocOpen(true)}
              onOpenDoc={handleOpenDoc}
              onTogglePin={handleToggleDocPin}
              onDeleteDoc={handleDeleteDoc}
              onSeedDocs={handleSeedDocs}
            />
          )}

          {activeTab === "suivi" && canSeeTracker && (
            <TrackerPage
              cases={cases}
              tasksByCase={tasksByCase}
              isLiveSync={Boolean(authUser)}
              canCreateCase={canCreateCase}
              canUpdateTask={canUpdateTask}
              onOpenNewCase={() => {
                setNewArrivalDefaultRole(selectedRoleId);
                setNewArrivalOpen(true);
              }}
              onOpenCase={(id) => setOpenCaseId(id)}
              onOpenNewcomerView={(id) => {
                setSelectedNewcomerCaseId(id);
                setActiveTab("parcours");
              }}
              onQuickUpdateTaskStatus={(caseId, taskId, status) =>
                handleUpdateTask(caseId, taskId, { status })
              }
              onGoToAccount={() => setActiveTab("compte")}
            />
          )}

          {activeTab === "compte" && (
            <AccountPage
              userProfile={userProfile}
              allUsers={allUsers}
              selectedRoleId={selectedRoleId}
              onSelectRoleId={handleSelectRoleId}
              onUpdateUserRole={handleUpdateUserRole}
              onSeedContacts={handleSeedContacts}
              onSeedDemoCases={handleSeedDemoCases}
              onSeedDocuments={handleSeedDocs}
              showToast={showToast}
            />
          )}
        </motion.div>
      </AnimatePresence>

      {/* Sheets */}
      <GlobalSearchSheet
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        cases={cases}
        documents={documents}
        canSeeAdminTabs={canSeeAdminTabs}
        canSeeTracker={canSeeTracker}
        onOpenRole={(id) => setOpenRoleId(id)}
        onOpenCase={(id) => {
          setActiveTab("suivi");
          setOpenCaseId(id);
        }}
        onOpenDoc={(docItem) => {
          setActiveTab("documents");
          handleOpenDoc(docItem);
        }}
        onNavigate={setActiveTab}
      />

      <RoleDetailSheet
        role={openRole}
        checkedItems={checkedItems}
        onToggleCheck={handleToggleCheck}
        onCreateArrivalForRole={(roleId) => {
          setOpenRoleId(null);
          setNewArrivalDefaultRole(roleId);
          setNewArrivalOpen(true);
        }}
        onClose={() => setOpenRoleId(null)}
      />

      <NewArrivalSheet
        open={newArrivalOpen}
        defaultRoleId={newArrivalDefaultRole}
        isLiveSync={useLiveTracker}
        onClose={() => setNewArrivalOpen(false)}
        onSubmit={handleCreateCase}
      />

      <CaseDetailSheet
        onboardingCase={openCase}
        tasks={openCase ? tasksByCase[openCase.id] || [] : []}
        newcomerTasks={openCase ? newcomerTasksByCase[openCase.id] || [] : []}
        appointments={openCase ? appointmentsByCase[openCase.id] || [] : []}
        quizzes={openCase ? quizzesByCase[openCase.id] || [] : []}
        isLiveSync={useLiveTracker}
        canManage={canCreateCase}
        canUpdateTask={canUpdateTask}
        onUpdateCase={handleUpdateCase}
        onUpdateTask={handleUpdateTask}
        onAddTask={handleAddCustomTask}
        onDeleteTask={handleDeleteTask}
        onAddNewcomerTask={handleAddNewcomerTask}
        onToggleNewcomerTask={handleToggleNewcomerTask}
        onDeleteNewcomerTask={handleDeleteNewcomerTask}
        onAddAppointment={handleAddAppointment}
        onUpdateAppointmentStatus={handleUpdateAppointmentStatus}
        onDeleteAppointment={handleDeleteAppointment}
        onUpsertQuiz={handleUpsertCaseQuiz}
        onDeleteQuiz={handleDeleteCaseQuiz}
        onResetQuizzes={handleResetCaseQuizzes}
        onProvisionAccount={handleProvisionNewcomerAccess}
        onSendPasswordReset={handleSendPasswordReset}
        onDeleteCase={handleDeleteCase}
        onOpenNewcomerPreview={(id) => {
          setSelectedNewcomerCaseId(id);
          setActiveTab("parcours");
        }}
        onClose={() => setOpenCaseId(null)}
      />

      <AddDocumentSheet
        open={addDocOpen}
        onClose={() => setAddDocOpen(false)}
        creatorName={userProfile?.displayName || "Direction MAS"}
        onSubmit={handleCreateDoc}
      />

      <DocumentPreviewSheet
        docItem={previewDoc}
        fileDataUrl={previewFileDataUrl}
        loadingFile={loadingPreviewFile}
        onClose={() => {
          setPreviewDoc(null);
          setPreviewFileDataUrl(null);
        }}
      />

      {/* Toast (portaled above all sheets and modals) */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {toast && (
              <motion.div
                className="toast"
                role="status"
                aria-live="polite"
                initial={{ opacity: 0, x: "-50%", y: 16, scale: 0.96 }}
                animate={{ opacity: 1, x: "-50%", y: 0, scale: 1 }}
                exit={{ opacity: 0, x: "-50%", y: 10, scale: 0.96 }}
                transition={{ type: "spring", bounce: 0, duration: 0.25 }}
              >
                {toast}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </AppShell>
  );
}
