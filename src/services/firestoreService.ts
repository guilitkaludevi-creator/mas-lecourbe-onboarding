import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "../firebase/config";
import { DEFAULT_CONTACTS } from "../data/masKnowledge";
import { DEFAULT_DOCUMENTS } from "../data/defaultDocuments";
import {
  DEFAULT_NEWCOMER_MODULES,
  buildDefaultCaseQuizzes,
  buildDemoData,
} from "../data/onboardingTemplates";
import type {
  AccessRole,
  AppointmentStatus,
  CaseQuiz,
  CaseStatus,
  ContractType,
  DocCategory,
  DocKind,
  MasContact,
  MasDocument,
  MasDocumentFile,
  MasUnit,
  NewcomerModulesConfig,
  NewcomerTask,
  NewcomerTaskCategory,
  OnboardingAppointment,
  OnboardingCase,
  OnboardingTask,
  QuizResultMap,
  StakeholderKey,
  TaskStatus,
  UserProfile,
  UserProgress,
  WelcomeInfo,
} from "../types/models";

// Real-time listeners (onSnapshot) are used intentionally across this collaborative
// onboarding workspace so RH, DSI, Logistique, and managers see task updates instantly
// and benefit from offline persistence on mobile devices.

export function subscribeUserProfile(
  uid: string,
  onData: (profile: UserProfile | null) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, "users", uid),
    (snap) => {
      onData(snap.exists() ? (snap.data() as UserProfile) : null);
    },
    (err) => onError?.(err)
  );
}

export async function updateOwnJobRole(uid: string, jobRoleId: string): Promise<void> {
  await updateDoc(doc(db, "users", uid), {
    jobRoleId,
    updatedAt: serverTimestamp(),
  });
}

export function subscribeAllUsers(
  onData: (users: UserProfile[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, "users"), orderBy("displayName", "asc"));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ ...(d.data() as UserProfile), uid: d.id })));
    },
    (err) => onError?.(err)
  );
}

export async function updateUserAccessRole(
  targetUid: string,
  accessRole: AccessRole,
  intervenantDepartment: StakeholderKey | ""
): Promise<void> {
  await updateDoc(doc(db, "users", targetUid), {
    accessRole,
    intervenantDepartment,
    updatedAt: serverTimestamp(),
  });
}

export function subscribeUserProgress(
  uid: string,
  onData: (progress: UserProgress | null) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, "user_progress", uid),
    (snap) => {
      onData(snap.exists() ? (snap.data() as UserProgress) : null);
    },
    (err) => onError?.(err)
  );
}

export async function saveUserProgress(
  uid: string,
  jobRoleId: string,
  checkedItems: string[]
): Promise<void> {
  await setDoc(
    doc(db, "user_progress", uid),
    {
      uid,
      jobRoleId,
      checkedItems: checkedItems.slice(0, 200),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function saveQuizScores(
  uid: string,
  jobRoleId: string,
  checkedItems: string[],
  quizScores: QuizResultMap
): Promise<void> {
  await setDoc(
    doc(db, "user_progress", uid),
    {
      uid,
      jobRoleId,
      checkedItems: checkedItems.slice(0, 200),
      quizScores,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export function subscribeOnboardingCases(
  onData: (cases: OnboardingCase[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, "onboarding_cases"), orderBy("startDate", "asc"));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ ...(d.data() as OnboardingCase), id: d.id })));
    },
    (err) => onError?.(err)
  );
}

/**
 * Subscribe to the signed-in newcomer's own onboarding case(s)
 * matched by verified email (`candidateEmail`) or linked UID (`linkedUid`).
 */
export function subscribeMyOnboardingCases(
  uid: string,
  email: string,
  emailVerified: boolean,
  onData: (cases: OnboardingCase[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const byUid = new Map<string, OnboardingCase>();
  const byEmail = new Map<string, OnboardingCase>();

  const emit = () => {
    const merged = new Map<string, OnboardingCase>([...byUid, ...byEmail]);
    const list = Array.from(merged.values()).sort((a, b) =>
      a.startDate.localeCompare(b.startDate)
    );
    onData(list);
  };

  const qUid = query(collection(db, "onboarding_cases"), where("linkedUid", "==", uid));
  const unsubUid = onSnapshot(
    qUid,
    (snap) => {
      byUid.clear();
      snap.docs.forEach((d) => byUid.set(d.id, { ...(d.data() as OnboardingCase), id: d.id }));
      emit();
    },
    (err) => onError?.(err)
  );

  let unsubEmail: Unsubscribe = () => {};
  const cleanEmail = email.trim().toLowerCase();
  if (cleanEmail && emailVerified) {
    const qEmail = query(
      collection(db, "onboarding_cases"),
      where("candidateEmail", "==", cleanEmail)
    );
    unsubEmail = onSnapshot(
      qEmail,
      (snap) => {
        byEmail.clear();
        snap.docs.forEach((d) => byEmail.set(d.id, { ...(d.data() as OnboardingCase), id: d.id }));
        emit();
      },
      (err) => onError?.(err)
    );
  }

  return () => {
    unsubUid();
    unsubEmail();
  };
}

export function subscribeNewcomerTasks(
  caseId: string,
  onData: (tasks: NewcomerTask[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(
    collection(db, "onboarding_cases", caseId, "newcomer_tasks"),
    orderBy("sortOrder", "asc")
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => ({ ...(d.data() as NewcomerTask), id: d.id, caseId }))
      );
    },
    (err) => onError?.(err)
  );
}

export function subscribeAppointments(
  caseId: string,
  onData: (appointments: OnboardingAppointment[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(
    collection(db, "onboarding_cases", caseId, "appointments"),
    orderBy("date", "asc")
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => ({ ...(d.data() as OnboardingAppointment), id: d.id, caseId }))
      );
    },
    (err) => onError?.(err)
  );
}

export function subscribeCaseTasks(
  caseId: string,
  onData: (tasks: OnboardingTask[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(
    collection(db, "onboarding_cases", caseId, "tasks"),
    orderBy("sortOrder", "asc")
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => ({ ...(d.data() as OnboardingTask), id: d.id, caseId }))
      );
    },
    (err) => onError?.(err)
  );
}

export interface CreateCaseInput {
  fullName: string;
  jobRoleId: string;
  jobRoleTitle: string;
  unit: MasUnit;
  contractType: ContractType;
  startDate: string;
  tutorName: string;
  managerName: string;
  candidateEmail?: string;
  linkedUid?: string;
  welcomeInfo?: WelcomeInfo;
  enabledModules?: NewcomerModulesConfig;
  quizzes?: Omit<CaseQuiz, "id" | "caseId">[];
  notes: string;
}

export async function createOnboardingCaseWithTasks(
  input: CreateCaseInput,
  tasks: Omit<OnboardingTask, "id" | "caseId">[],
  creatorUid: string,
  newcomerTasks: Omit<NewcomerTask, "id" | "caseId">[] = [],
  appointments: Omit<OnboardingAppointment, "id" | "caseId">[] = [],
  quizzes?: Omit<CaseQuiz, "id" | "caseId">[]
): Promise<string> {
  const batch = writeBatch(db);
  const caseRef = doc(collection(db, "onboarding_cases"));
  const resolvedQuizzes = quizzes ?? input.quizzes ?? buildDefaultCaseQuizzes();

  const status: CaseStatus = "active";
  batch.set(caseRef, {
    fullName: input.fullName.trim().slice(0, 100),
    jobRoleId: input.jobRoleId,
    jobRoleTitle: input.jobRoleTitle.slice(0, 120),
    unit: input.unit,
    contractType: input.contractType,
    startDate: input.startDate,
    tutorName: input.tutorName.trim().slice(0, 100),
    managerName: input.managerName.trim().slice(0, 100),
    managerUid: creatorUid,
    candidateEmail: (input.candidateEmail || "").trim().toLowerCase().slice(0, 254),
    linkedUid: (input.linkedUid || "").slice(0, 128),
    ...(input.welcomeInfo ? { welcomeInfo: input.welcomeInfo } : {}),
    enabledModules: input.enabledModules || { ...DEFAULT_NEWCOMER_MODULES },
    status,
    notes: input.notes.trim().slice(0, 1000),
    totalTasks: tasks.length,
    doneTasks: 0,
    blockedTasks: 0,
    newcomerTotalTasks: newcomerTasks.length,
    newcomerDoneTasks: 0,
    createdByUid: creatorUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  tasks.forEach((t, idx) => {
    const taskRef = doc(collection(db, "onboarding_cases", caseRef.id, "tasks"));
    batch.set(taskRef, {
      caseId: caseRef.id,
      title: t.title.slice(0, 160),
      description: t.description.slice(0, 600),
      stakeholder: t.stakeholder,
      milestone: t.milestone,
      dueDate: t.dueDate,
      status: t.status,
      priority: t.priority,
      note: t.note.slice(0, 600),
      sortOrder: idx + 1,
      updatedByUid: creatorUid,
      updatedAt: serverTimestamp(),
    });
  });

  newcomerTasks.forEach((nt, idx) => {
    const ntRef = doc(collection(db, "onboarding_cases", caseRef.id, "newcomer_tasks"));
    batch.set(ntRef, {
      caseId: caseRef.id,
      title: nt.title.slice(0, 160),
      description: nt.description.slice(0, 600),
      category: nt.category,
      contactPerson: nt.contactPerson.slice(0, 100),
      location: nt.location.slice(0, 120),
      milestone: nt.milestone,
      dueDate: nt.dueDate,
      completed: nt.completed,
      newcomerNote: nt.newcomerNote.slice(0, 600),
      assignedByName: nt.assignedByName.slice(0, 80),
      sortOrder: idx + 1,
      updatedByUid: creatorUid,
      updatedAt: serverTimestamp(),
    });
  });

  appointments.forEach((appt) => {
    const apptRef = doc(collection(db, "onboarding_cases", caseRef.id, "appointments"));
    batch.set(apptRef, {
      caseId: caseRef.id,
      title: appt.title.slice(0, 140),
      date: appt.date,
      time: appt.time.slice(0, 10),
      duration: appt.duration.slice(0, 30),
      location: appt.location.slice(0, 120),
      withPerson: appt.withPerson.slice(0, 120),
      topic: appt.topic.slice(0, 500),
      linkedTaskTitle: appt.linkedTaskTitle.slice(0, 160),
      status: appt.status,
      createdByUid: creatorUid,
      updatedAt: serverTimestamp(),
    });
  });

  resolvedQuizzes.forEach((quiz, idx) => {
    const qRef = doc(collection(db, "onboarding_cases", caseRef.id, "quizzes"));
    batch.set(qRef, {
      caseId: caseRef.id,
      title: quiz.title.trim().slice(0, 120),
      shortTitle: quiz.shortTitle.trim().slice(0, 40),
      emoji: quiz.emoji.trim().slice(0, 12) || "✨",
      accent: quiz.accent.trim().slice(0, 20) || "#0a84ff",
      description: quiz.description.trim().slice(0, 300),
      enabled: Boolean(quiz.enabled),
      sortOrder: Math.min(100, Math.max(0, Math.round(quiz.sortOrder ?? idx + 1))),
      questions: quiz.questions.slice(0, 15),
      updatedAt: serverTimestamp(),
    });
  });

  await batch.commit();
  return caseRef.id;
}

export async function updateOnboardingCase(
  caseId: string,
  patch: Partial<
    Pick<
      OnboardingCase,
      | "fullName"
      | "unit"
      | "contractType"
      | "startDate"
      | "tutorName"
      | "managerName"
      | "candidateEmail"
      | "linkedUid"
      | "welcomeInfo"
      | "enabledModules"
      | "status"
      | "notes"
    >
  >
): Promise<void> {
  const cleanPatch: Record<string, unknown> = { ...patch, updatedAt: serverTimestamp() };
  if (patch.candidateEmail !== undefined) {
    cleanPatch.candidateEmail = patch.candidateEmail.trim().toLowerCase().slice(0, 254);
  }
  await updateDoc(doc(db, "onboarding_cases", caseId), cleanPatch);
}

export async function recalculateCaseCounters(caseId: string): Promise<void> {
  const tasksSnap = await getDocs(collection(db, "onboarding_cases", caseId, "tasks"));
  let doneTasks = 0;
  let blockedTasks = 0;
  tasksSnap.forEach((d) => {
    const status = d.data().status as TaskStatus;
    if (status === "done") doneTasks += 1;
    if (status === "blocked") blockedTasks += 1;
  });
  await updateDoc(doc(db, "onboarding_cases", caseId), {
    totalTasks: tasksSnap.size,
    doneTasks,
    blockedTasks,
    updatedAt: serverTimestamp(),
  });
}

export async function updateTaskStatusAndNote(
  caseId: string,
  taskId: string,
  patch: { status?: TaskStatus; note?: string; priority?: "normale" | "haute" },
  actorUid: string
): Promise<void> {
  const payload: Record<string, unknown> = {
    updatedByUid: actorUid,
    updatedAt: serverTimestamp(),
  };
  if (patch.status !== undefined) {
    payload.status = patch.status;
    if (patch.status === "done") {
      payload.completedByUid = actorUid;
      payload.completedAt = serverTimestamp();
    }
  }
  if (patch.note !== undefined) {
    payload.note = patch.note.slice(0, 600);
  }
  if (patch.priority !== undefined) {
    payload.priority = patch.priority;
  }

  await updateDoc(doc(db, "onboarding_cases", caseId, "tasks", taskId), payload);
  await recalculateCaseCounters(caseId);
}

export async function addCustomTask(
  caseId: string,
  input: {
    title: string;
    description: string;
    stakeholder: StakeholderKey;
    milestone: OnboardingTask["milestone"];
    dueDate: string;
    priority: "normale" | "haute";
    sortOrder: number;
  },
  actorUid: string
): Promise<void> {
  await addDoc(collection(db, "onboarding_cases", caseId, "tasks"), {
    caseId,
    title: input.title.trim().slice(0, 160),
    description: input.description.trim().slice(0, 600),
    stakeholder: input.stakeholder,
    milestone: input.milestone,
    dueDate: input.dueDate,
    status: "todo",
    priority: input.priority,
    note: "",
    sortOrder: input.sortOrder,
    updatedByUid: actorUid,
    updatedAt: serverTimestamp(),
  });
  await recalculateCaseCounters(caseId);
}

export async function deleteTask(caseId: string, taskId: string): Promise<void> {
  await deleteDoc(doc(db, "onboarding_cases", caseId, "tasks", taskId));
  await recalculateCaseCounters(caseId);
}

export async function deleteOnboardingCaseWithTasks(caseId: string): Promise<void> {
  const [tasksSnap, newcomerSnap, apptsSnap, quizzesSnap] = await Promise.all([
    getDocs(collection(db, "onboarding_cases", caseId, "tasks")),
    getDocs(collection(db, "onboarding_cases", caseId, "newcomer_tasks")),
    getDocs(collection(db, "onboarding_cases", caseId, "appointments")),
    getDocs(collection(db, "onboarding_cases", caseId, "quizzes")),
  ]);
  const batch = writeBatch(db);
  tasksSnap.forEach((d) => batch.delete(d.ref));
  newcomerSnap.forEach((d) => batch.delete(d.ref));
  apptsSnap.forEach((d) => batch.delete(d.ref));
  quizzesSnap.forEach((d) => batch.delete(d.ref));
  batch.delete(doc(db, "onboarding_cases", caseId));
  await batch.commit();
}

// ============================================================
// Per-case Modular Quizzes (onboarding_cases/{caseId}/quizzes)
// ============================================================

export function subscribeCaseQuizzes(
  caseId: string,
  onData: (quizzes: CaseQuiz[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(
    collection(db, "onboarding_cases", caseId, "quizzes"),
    orderBy("sortOrder", "asc")
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => ({ ...(d.data() as CaseQuiz), id: d.id, caseId }))
      );
    },
    (err) => onError?.(err)
  );
}

export async function upsertCaseQuiz(
  caseId: string,
  quiz: Omit<CaseQuiz, "id" | "caseId" | "updatedAt">,
  quizId?: string
): Promise<string> {
  const ref = quizId
    ? doc(db, "onboarding_cases", caseId, "quizzes", quizId)
    : doc(collection(db, "onboarding_cases", caseId, "quizzes"));
  await setDoc(ref, {
    caseId,
    title: (quiz.title.trim() || "Nouveau quiz").slice(0, 120),
    shortTitle: (quiz.shortTitle.trim() || quiz.title.trim() || "Quiz").slice(0, 40),
    emoji: (quiz.emoji.trim() || "✨").slice(0, 12),
    accent: (quiz.accent.trim() || "#0a84ff").slice(0, 20),
    description: quiz.description.trim().slice(0, 300),
    enabled: Boolean(quiz.enabled),
    sortOrder: Math.min(100, Math.max(0, Math.round(quiz.sortOrder))),
    questions: quiz.questions.slice(0, 15).map((q, idx) => ({
      id: q.id || `q-${Date.now()}-${idx}`,
      question: q.question.trim().slice(0, 240),
      options: q.options.slice(0, 6).map((opt) => opt.trim().slice(0, 140)),
      correctIndex: Math.max(0, Math.min(q.options.length - 1, q.correctIndex)),
      explanation: q.explanation.trim().slice(0, 320),
    })),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function deleteCaseQuiz(caseId: string, quizId: string): Promise<void> {
  await deleteDoc(doc(db, "onboarding_cases", caseId, "quizzes", quizId));
}

export async function resetCaseQuizzesToDefault(caseId: string): Promise<void> {
  const existing = await getDocs(collection(db, "onboarding_cases", caseId, "quizzes"));
  const batch = writeBatch(db);
  existing.forEach((d) => batch.delete(d.ref));
  buildDefaultCaseQuizzes().forEach((quiz, idx) => {
    const qRef = doc(collection(db, "onboarding_cases", caseId, "quizzes"));
    batch.set(qRef, {
      caseId,
      title: quiz.title.slice(0, 120),
      shortTitle: quiz.shortTitle.slice(0, 40),
      emoji: quiz.emoji.slice(0, 12),
      accent: quiz.accent.slice(0, 20),
      description: quiz.description.slice(0, 300),
      enabled: true,
      sortOrder: idx + 1,
      questions: quiz.questions.slice(0, 15),
      updatedAt: serverTimestamp(),
    });
  });
  await batch.commit();
}

// ============================================================
// Newcomer Missions (newcomer_tasks) & Appointments
// ============================================================

export async function recalculateNewcomerCounters(caseId: string): Promise<void> {
  const snap = await getDocs(collection(db, "onboarding_cases", caseId, "newcomer_tasks"));
  let done = 0;
  snap.forEach((d) => {
    if (d.data().completed === true) done += 1;
  });
  await updateDoc(doc(db, "onboarding_cases", caseId), {
    newcomerTotalTasks: snap.size,
    newcomerDoneTasks: done,
    updatedAt: serverTimestamp(),
  });
}

export async function addNewcomerTask(
  caseId: string,
  input: {
    title: string;
    description: string;
    category: NewcomerTaskCategory;
    contactPerson: string;
    location: string;
    milestone: NewcomerTask["milestone"];
    dueDate: string;
    assignedByName: string;
    sortOrder: number;
  },
  actorUid: string
): Promise<void> {
  await addDoc(collection(db, "onboarding_cases", caseId, "newcomer_tasks"), {
    caseId,
    title: input.title.trim().slice(0, 160),
    description: input.description.trim().slice(0, 600),
    category: input.category,
    contactPerson: input.contactPerson.trim().slice(0, 100),
    location: input.location.trim().slice(0, 120),
    milestone: input.milestone,
    dueDate: input.dueDate,
    completed: false,
    newcomerNote: "",
    assignedByName: input.assignedByName.trim().slice(0, 80) || "Direction MAS",
    sortOrder: input.sortOrder,
    updatedByUid: actorUid,
    updatedAt: serverTimestamp(),
  });
  await recalculateNewcomerCounters(caseId);
}

export async function toggleNewcomerTask(
  caseId: string,
  taskId: string,
  patch: { completed?: boolean; newcomerNote?: string },
  actorUid: string,
  newDoneCount?: number
): Promise<void> {
  const payload: Record<string, unknown> = {
    updatedByUid: actorUid,
    updatedAt: serverTimestamp(),
  };
  if (patch.completed !== undefined) {
    payload.completed = patch.completed;
    if (patch.completed) {
      payload.completedAt = serverTimestamp();
    }
  }
  if (patch.newcomerNote !== undefined) {
    payload.newcomerNote = patch.newcomerNote.slice(0, 600);
  }
  await updateDoc(doc(db, "onboarding_cases", caseId, "newcomer_tasks", taskId), payload);
  if (newDoneCount !== undefined) {
    await updateDoc(doc(db, "onboarding_cases", caseId), {
      newcomerDoneTasks: Math.max(0, newDoneCount),
      updatedAt: serverTimestamp(),
    });
  } else {
    await recalculateNewcomerCounters(caseId);
  }
}

export async function deleteNewcomerTask(caseId: string, taskId: string): Promise<void> {
  await deleteDoc(doc(db, "onboarding_cases", caseId, "newcomer_tasks", taskId));
  await recalculateNewcomerCounters(caseId);
}

export async function addAppointment(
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
  },
  actorUid: string
): Promise<void> {
  await addDoc(collection(db, "onboarding_cases", caseId, "appointments"), {
    caseId,
    title: input.title.trim().slice(0, 140),
    date: input.date,
    time: input.time.trim().slice(0, 10),
    duration: input.duration.trim().slice(0, 30),
    location: input.location.trim().slice(0, 120),
    withPerson: input.withPerson.trim().slice(0, 120),
    topic: input.topic.trim().slice(0, 500),
    linkedTaskTitle: input.linkedTaskTitle.trim().slice(0, 160),
    status: "scheduled",
    createdByUid: actorUid,
    updatedAt: serverTimestamp(),
  });
}

export async function updateAppointmentStatus(
  caseId: string,
  apptId: string,
  status: AppointmentStatus
): Promise<void> {
  await updateDoc(doc(db, "onboarding_cases", caseId, "appointments", apptId), {
    status,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteAppointment(caseId: string, apptId: string): Promise<void> {
  await deleteDoc(doc(db, "onboarding_cases", caseId, "appointments", apptId));
}

export function subscribeContacts(
  onData: (contacts: MasContact[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, "mas_contacts"), orderBy("sortOrder", "asc"));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ ...(d.data() as MasContact), id: d.id })));
    },
    (err) => onError?.(err)
  );
}

export async function upsertContact(
  contact: Omit<MasContact, "id" | "updatedAt">,
  id?: string
): Promise<void> {
  const ref = id ? doc(db, "mas_contacts", id) : doc(collection(db, "mas_contacts"));
  await setDoc(ref, {
    roleTitle: contact.roleTitle.trim().slice(0, 120),
    department: contact.department,
    phone: contact.phone.trim().slice(0, 40),
    email: contact.email.trim().slice(0, 120),
    availability: contact.availability.trim().slice(0, 80),
    location: contact.location.trim().slice(0, 100),
    sortOrder: contact.sortOrder,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteContact(contactId: string): Promise<void> {
  await deleteDoc(doc(db, "mas_contacts", contactId));
}

export async function seedDefaultContactsIfEmpty(): Promise<number> {
  const existing = await getDocs(collection(db, "mas_contacts"));
  if (!existing.empty) return 0;
  const batch = writeBatch(db);
  DEFAULT_CONTACTS.forEach((c) => {
    const ref = doc(collection(db, "mas_contacts"));
    batch.set(ref, {
      ...c,
      updatedAt: serverTimestamp(),
    });
  });
  await batch.commit();
  return DEFAULT_CONTACTS.length;
}

export async function seedDemoCasesIfEmpty(creatorUid: string): Promise<number> {
  const existing = await getDocs(collection(db, "onboarding_cases"));
  if (!existing.empty) return 0;

  const { cases, tasksByCase, newcomerTasksByCase, appointmentsByCase, quizzesByCase } = buildDemoData();
  for (const c of cases) {
    const tasks = tasksByCase[c.id] || [];
    const newcomerTasks = newcomerTasksByCase[c.id] || [];
    const appointments = appointmentsByCase[c.id] || [];
    const quizzes = quizzesByCase[c.id] || buildDefaultCaseQuizzes();
    const batch = writeBatch(db);
    const caseRef = doc(collection(db, "onboarding_cases"));
    batch.set(caseRef, {
      fullName: c.fullName,
      jobRoleId: c.jobRoleId,
      jobRoleTitle: c.jobRoleTitle,
      unit: c.unit,
      contractType: c.contractType,
      startDate: c.startDate,
      tutorName: c.tutorName,
      managerName: c.managerName,
      managerUid: creatorUid,
      candidateEmail: c.candidateEmail || "",
      linkedUid: "",
      ...(c.welcomeInfo ? { welcomeInfo: c.welcomeInfo } : {}),
      enabledModules: c.enabledModules || { ...DEFAULT_NEWCOMER_MODULES },
      status: c.status,
      notes: c.notes,
      totalTasks: tasks.length,
      doneTasks: tasks.filter((t) => t.status === "done").length,
      blockedTasks: tasks.filter((t) => t.status === "blocked").length,
      newcomerTotalTasks: newcomerTasks.length,
      newcomerDoneTasks: newcomerTasks.filter((t) => t.completed).length,
      createdByUid: creatorUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    tasks.forEach((t, idx) => {
      const tRef = doc(collection(db, "onboarding_cases", caseRef.id, "tasks"));
      batch.set(tRef, {
        caseId: caseRef.id,
        title: t.title,
        description: t.description,
        stakeholder: t.stakeholder,
        milestone: t.milestone,
        dueDate: t.dueDate,
        status: t.status,
        priority: t.priority,
        note: t.note,
        sortOrder: idx + 1,
        updatedByUid: creatorUid,
        updatedAt: serverTimestamp(),
      });
    });
    newcomerTasks.forEach((nt, idx) => {
      const ntRef = doc(collection(db, "onboarding_cases", caseRef.id, "newcomer_tasks"));
      batch.set(ntRef, {
        caseId: caseRef.id,
        title: nt.title,
        description: nt.description,
        category: nt.category,
        contactPerson: nt.contactPerson,
        location: nt.location,
        milestone: nt.milestone,
        dueDate: nt.dueDate,
        completed: nt.completed,
        newcomerNote: nt.newcomerNote,
        assignedByName: nt.assignedByName,
        sortOrder: idx + 1,
        updatedByUid: creatorUid,
        updatedAt: serverTimestamp(),
      });
    });
    appointments.forEach((appt) => {
      const aRef = doc(collection(db, "onboarding_cases", caseRef.id, "appointments"));
      batch.set(aRef, {
        caseId: caseRef.id,
        title: appt.title,
        date: appt.date,
        time: appt.time,
        duration: appt.duration,
        location: appt.location,
        withPerson: appt.withPerson,
        topic: appt.topic,
        linkedTaskTitle: appt.linkedTaskTitle,
        status: appt.status,
        createdByUid: creatorUid,
        updatedAt: serverTimestamp(),
      });
    });
    quizzes.forEach((q, idx) => {
      const qRef = doc(collection(db, "onboarding_cases", caseRef.id, "quizzes"));
      batch.set(qRef, {
        caseId: caseRef.id,
        title: q.title,
        shortTitle: q.shortTitle,
        emoji: q.emoji,
        accent: q.accent,
        description: q.description,
        enabled: q.enabled,
        sortOrder: idx + 1,
        questions: q.questions,
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  }
  return cases.length;
}

// ============================================================
// Documents utiles (mas_documents + mas_document_files)
// ============================================================

export function subscribeDocuments(
  onData: (docs: MasDocument[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, "mas_documents"), orderBy("updatedAt", "desc"));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ ...(d.data() as MasDocument), id: d.id })));
    },
    (err) => onError?.(err)
  );
}

export interface CreateDocumentInput {
  title: string;
  category: DocCategory;
  kind: DocKind;
  summary: string;
  targetRoleIds: string[];
  pinned: boolean;
  externalUrl: string;
  bodyText: string;
  fileName: string;
  fileMimeType: string;
  fileSize: number;
  createdByName: string;
}

export async function createDocument(
  input: CreateDocumentInput,
  creatorUid: string,
  fileDataUrl?: string
): Promise<string> {
  const docRef = doc(collection(db, "mas_documents"));
  const meta = {
    title: input.title.trim().slice(0, 140),
    category: input.category,
    kind: input.kind,
    summary: input.summary.trim().slice(0, 400),
    targetRoleIds: input.targetRoleIds.slice(0, 20),
    pinned: input.pinned,
    externalUrl: input.externalUrl.trim().slice(0, 500),
    bodyText: input.bodyText.slice(0, 15000),
    fileName: input.fileName.slice(0, 160),
    fileMimeType: input.fileMimeType.slice(0, 100),
    fileSize: input.fileSize,
    createdByUid: creatorUid,
    createdByName: input.createdByName.trim().slice(0, 80) || "Direction MAS",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (input.kind === "file" && fileDataUrl) {
    const batch = writeBatch(db);
    batch.set(docRef, meta);
    batch.set(doc(db, "mas_document_files", docRef.id), {
      docId: docRef.id,
      fileName: meta.fileName,
      mimeType: meta.fileMimeType,
      dataUrl: fileDataUrl,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } else {
    await setDoc(docRef, meta);
  }
  return docRef.id;
}

export async function updateDocument(
  docId: string,
  patch: Partial<Pick<MasDocument, "title" | "category" | "summary" | "pinned" | "externalUrl" | "bodyText" | "targetRoleIds">>
): Promise<void> {
  await updateDoc(doc(db, "mas_documents", docId), {
    ...patch,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteDocument(docId: string, hasFilePayload: boolean): Promise<void> {
  if (hasFilePayload) {
    const batch = writeBatch(db);
    batch.delete(doc(db, "mas_document_files", docId));
    batch.delete(doc(db, "mas_documents", docId));
    await batch.commit();
  } else {
    await deleteDoc(doc(db, "mas_documents", docId));
  }
}

export async function fetchDocumentFileDataUrl(docId: string): Promise<string | null> {
  const snap = await getDoc(doc(db, "mas_document_files", docId));
  if (!snap.exists()) return null;
  const data = snap.data() as MasDocumentFile;
  return data.dataUrl || null;
}

export async function seedDefaultDocumentsIfEmpty(
  creatorUid: string,
  creatorName: string
): Promise<number> {
  const existing = await getDocs(collection(db, "mas_documents"));
  if (!existing.empty) return 0;
  const batch = writeBatch(db);
  DEFAULT_DOCUMENTS.forEach((item) => {
    const ref = doc(collection(db, "mas_documents"));
    batch.set(ref, {
      ...item,
      createdByUid: creatorUid,
      createdByName: creatorName.trim().slice(0, 80) || item.createdByName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });
  await batch.commit();
  return DEFAULT_DOCUMENTS.length;
}
