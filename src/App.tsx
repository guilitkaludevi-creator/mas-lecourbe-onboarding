import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import type { User } from "firebase/auth";
import { AppShell } from "./components/AppShell";
import { GlobalSearchSheet } from "./components/GlobalSearchSheet";
import { RoleDetailSheet } from "./components/RoleDetailSheet";
import { NewArrivalSheet } from "./components/NewArrivalSheet";
import { CaseDetailSheet } from "./components/CaseDetailSheet";
import { AddDocumentSheet } from "./components/AddDocumentSheet";
import { DocumentPreviewSheet } from "./components/DocumentPreviewSheet";
import { HomePage } from "./pages/HomePage";
import { RolesPage } from "./pages/RolesPage";
import { ToolkitPage } from "./pages/ToolkitPage";
import { BdpmPanel } from "./components/BdpmPanel";
import { DocumentsPage } from "./pages/DocumentsPage";
import { TrackerPage } from "./pages/TrackerPage";
import { AccountPage } from "./pages/AccountPage";
import { JOB_ROLES } from "./data/roles";
import { DEFAULT_DOCUMENTS } from "./data/defaultDocuments";
import { buildDemoData, buildTasksForArrival } from "./data/onboardingTemplates";
import { ensureUserProfile, subscribeToAuth } from "./services/authService";
import {
  addCustomTask,
  createDocument,
  createOnboardingCaseWithTasks,
  deleteDocument,
  deleteOnboardingCaseWithTasks,
  deleteTask,
  fetchDocumentFileDataUrl,
  saveUserProgress,
  seedDefaultContactsIfEmpty,
  seedDefaultDocumentsIfEmpty,
  seedDemoCasesIfEmpty,
  subscribeAllUsers,
  subscribeCaseTasks,
  subscribeContacts,
  subscribeDocuments,
  subscribeOnboardingCases,
  subscribeUserProfile,
  subscribeUserProgress,
  updateDocument,
  updateOwnJobRole,
  updateTaskStatusAndNote,
  updateUserAccessRole,
  type CreateCaseInput,
  type CreateDocumentInput,
} from "./services/firestoreService";
import type {
  AccessRole,
  MasContact,
  MasDocument,
  MilestoneKey,
  NavTab,
  OnboardingCase,
  OnboardingTask,
  StakeholderKey,
  TaskStatus,
  UserProfile,
} from "./types/models";

const LOCAL_CHECKS_KEY = "mas-accueil-checks-v1";
const LOCAL_ROLE_KEY = "mas-accueil-role-v1";
const LOCAL_THEME_KEY = "mas-accueil-theme-v1";

function readLocalChecks(): string[] {
  try {
    const raw = localStorage.getItem(LOCAL_CHECKS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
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

  // Live Firestore state (used when signed in with staff permissions)
  const [liveCases, setLiveCases] = useState<OnboardingCase[]>([]);
  const [liveTasksByCase, setLiveTasksByCase] = useState<Record<string, OnboardingTask[]>>({});

  // Sheets & UI state
  const [searchOpen, setSearchOpen] = useState(false);
  const [openRoleId, setOpenRoleId] = useState<string | null>(null);
  const [openCaseId, setOpenCaseId] = useState<string | null>(null);
  const [newArrivalOpen, setNewArrivalOpen] = useState(false);
  const [newArrivalDefaultRole, setNewArrivalDefaultRole] = useState<string>("as-aes-amp");
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number>(0);

  const showToast = (msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3000);
  };

  // Apply theme attribute
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem(LOCAL_THEME_KEY, theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  // Global Ctrl+K / Cmd+K search shortcut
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

  // Onboarding cases & tasks subscriptions (staff only)
  useEffect(() => {
    if (!authUser || !isStaff) {
      setLiveCases([]);
      return;
    }
    const unsub = subscribeOnboardingCases(setLiveCases, () => {
      showToast("Droits insuffisants pour lire les dossiers.");
    });
    return unsub;
  }, [authUser, isStaff]);

  useEffect(() => {
    if (!authUser || !isStaff || liveCases.length === 0) {
      setLiveTasksByCase({});
      return;
    }
    const unsubs = liveCases.map((c) =>
      subscribeCaseTasks(c.id, (tasks) => {
        setLiveTasksByCase((prev) => ({ ...prev, [c.id]: tasks }));
      })
    );
    return () => unsubs.forEach((u) => u());
  }, [authUser, isStaff, liveCases]);

  // Admin users list subscription
  useEffect(() => {
    if (!authUser || !isAdmin) {
      setAllUsers([]);
      return;
    }
    return subscribeAllUsers(setAllUsers);
  }, [authUser, isAdmin]);

  // Decide data source: live Firestore for authenticated staff/users, demo preview otherwise
  const useLiveTracker = Boolean(authUser && isStaff);
  const useLiveDocs = Boolean(authUser);
  const cases = useLiveTracker ? liveCases : demoCases;
  const tasksByCase = useLiveTracker ? liveTasksByCase : demoTasksByCase;
  const documents = useLiveDocs ? liveDocs : demoDocs;

  const canCreateCase = useLiveTracker ? isCadreOrAdmin : true;
  const canManageDocs = useLiveDocs ? isCadreOrAdmin : true;

  const canUpdateTask = (task: OnboardingTask): boolean => {
    if (!useLiveTracker) return true;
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

  // Document handlers
  const handleCreateDoc = async (input: CreateDocumentInput, fileDataUrl?: string) => {
    if (useLiveDocs && authUser) {
      await createDocument(input, authUser.uid, fileDataUrl);
      showToast("Document publié dans Firestore.");
      return;
    }
    const localId = `demo-doc-${Date.now()}`;
    setDemoDocs((prev) => [
      { ...input, id: localId, createdByUid: "demo" },
      ...prev,
    ]);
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
    setDemoDocs((prev) =>
      prev.map((d) => (d.id === docItem.id ? { ...d, pinned: !d.pinned } : d))
    );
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

  const handleCreateCase = async (input: CreateCaseInput) => {
    const generated = buildTasksForArrival(input.jobRoleId, input.contractType, input.startDate);
    if (useLiveTracker && authUser) {
      const newId = await createOnboardingCaseWithTasks(input, generated, authUser.uid);
      setOpenCaseId(newId);
      setActiveTab("suivi");
      showToast(`Dossier créé (${generated.length} tâches générées).`);
      return;
    }

    const caseId = `demo-${Date.now()}`;
    const mappedTasks: OnboardingTask[] = generated.map((t, idx) => ({
      ...t,
      id: `${caseId}-t-${idx + 1}`,
      caseId,
    }));
    const newCase: OnboardingCase = {
      id: caseId,
      fullName: input.fullName,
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
      createdByUid: "demo",
    };
    setDemoCases((prev) => [...prev, newCase]);
    setDemoTasksByCase((prev) => ({ ...prev, [caseId]: mappedTasks }));
    setOpenCaseId(caseId);
    setActiveTab("suivi");
    showToast(`Aperçu créé en local (${generated.length} tâches).`);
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
      const updated = (prev[caseId] || []).map((t) =>
        t.id === taskId ? { ...t, ...patch } : t
      );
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

  return (
    <AppShell
      activeTab={activeTab}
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
              selectedRoleId={selectedRoleId}
              onSelectRoleId={handleSelectRoleId}
              checkedItems={checkedItems}
              cases={cases}
              onOpenRole={(id) => setOpenRoleId(id)}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === "metiers" && (
            <RolesPage
              checkedItems={checkedItems}
              onOpenRole={(id) => setOpenRoleId(id)}
            />
          )}

          {activeTab === "outils" && (
            <ToolkitPage contacts={contacts} isLiveSync={Boolean(authUser)} />
          )}

          {activeTab === "bdpm" && <BdpmPanel />}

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

          {activeTab === "suivi" && (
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
        onClose={() => setNewArrivalOpen(false)}
        onSubmit={handleCreateCase}
      />

      <CaseDetailSheet
        onboardingCase={openCase}
        tasks={openCase ? tasksByCase[openCase.id] || [] : []}
        canManage={canCreateCase}
        canUpdateTask={canUpdateTask}
        onUpdateTask={handleUpdateTask}
        onAddTask={handleAddCustomTask}
        onDeleteTask={handleDeleteTask}
        onDeleteCase={handleDeleteCase}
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
