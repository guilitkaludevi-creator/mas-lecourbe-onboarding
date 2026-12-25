import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import type { User } from "firebase/auth";
import { AppShell } from "./components/AppShell";
import { GlobalSearchSheet } from "./components/GlobalSearchSheet";
import { RoleDetailSheet } from "./components/RoleDetailSheet";
import { NewArrivalSheet } from "./components/NewArrivalSheet";
import { CaseDetailSheet } from "./components/CaseDetailSheet";
import { HomePage } from "./pages/HomePage";
import { RolesPage } from "./pages/RolesPage";
import { ToolkitPage } from "./pages/ToolkitPage";
import { TrackerPage } from "./pages/TrackerPage";
import { AccountPage } from "./pages/AccountPage";
import { JOB_ROLES } from "./data/roles";
import { buildDemoData, buildTasksForArrival } from "./data/onboardingTemplates";
import { ensureUserProfile, subscribeToAuth } from "./services/authService";
import {
  addCustomTask,
  createOnboardingCaseWithTasks,
  deleteOnboardingCaseWithTasks,
  deleteTask,
  saveUserProgress,
  seedDefaultContactsIfEmpty,
  seedDemoCasesIfEmpty,
  subscribeAllUsers,
  subscribeCaseTasks,
  subscribeContacts,
  subscribeOnboardingCases,
  subscribeUserProfile,
  subscribeUserProgress,
  updateOwnJobRole,
  updateTaskStatusAndNote,
  updateUserAccessRole,
  type CreateCaseInput,
} from "./services/firestoreService";
import type {
  AccessRole,
  MasContact,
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

  // Apply theme attribute & dynamic theme-color meta
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    const hex = theme === "dark" ? "#060b16" : "#eaf1fa";
    document.querySelectorAll('meta[name="theme-color"]').forEach((el) => {
      el.setAttribute("content", hex);
    });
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
        setContacts([]);
        return;
      }
      void ensureUserProfile(user).catch(() => {
        showToast("Impossible de charger le profil Firestore.");
      });
    });
    return unsub;
  }, []);

  // Profile, progress, and contacts subscriptions when authenticated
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
    return () => {
      unsubProfile();
      unsubProgress();
      unsubContacts();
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

  // Decide data source: live Firestore for authenticated staff, demo preview otherwise
  const useLiveTracker = Boolean(authUser && isStaff);
  const cases = useLiveTracker ? liveCases : demoCases;
  const tasksByCase = useLiveTracker ? liveTasksByCase : demoTasksByCase;

  const canCreateCase = useLiveTracker ? isCadreOrAdmin : true;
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

  const handleCreateCase = async (input: CreateCaseInput) => {
    const generated = buildTasksForArrival(input.jobRoleId, input.contractType, input.startDate);
    if (useLiveTracker && authUser) {
      const newId = await createOnboardingCaseWithTasks(input, generated, authUser.uid);
      setOpenCaseId(newId);
      setActiveTab("suivi");
      showToast(`Dossier créé (${generated.length} tâches générées).`);
      return;
    }

    // Local demo creation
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

    // Local demo update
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
    <MotionConfig reducedMotion="user">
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
          initial={{ opacity: 0, y: 10, scale: 0.988, filter: "blur(4px)" }}
          animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
          exit={{
            opacity: 0,
            y: -6,
            scale: 0.992,
            filter: "blur(3px)",
            transition: { duration: 0.26, ease: [0.22, 1, 0.36, 1] },
          }}
          transition={{ duration: 0.44, ease: [0.22, 1, 0.36, 1] }}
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
        onOpenRole={(id) => setOpenRoleId(id)}
        onOpenCase={(id) => {
          setActiveTab("suivi");
          setOpenCaseId(id);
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

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            className="toast"
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, x: "-50%", y: 16, scale: 0.96, filter: "blur(4px)" }}
            animate={{ opacity: 1, x: "-50%", y: 0, scale: 1, filter: "blur(0px)" }}
            exit={{
              opacity: 0,
              x: "-50%",
              y: 10,
              scale: 0.96,
              filter: "blur(3px)",
              transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
            }}
            transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </AppShell>
    </MotionConfig>
  );
}
