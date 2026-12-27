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
  writeBatch,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "../firebase/config";
import { DEFAULT_CONTACTS } from "../data/masKnowledge";
import { DEFAULT_DOCUMENTS } from "../data/defaultDocuments";
import { buildDemoData } from "../data/onboardingTemplates";
import type {
  AccessRole,
  CaseStatus,
  ContractType,
  DocCategory,
  DocKind,
  MasContact,
  MasDocument,
  MasDocumentFile,
  MasUnit,
  OnboardingCase,
  OnboardingTask,
  StakeholderKey,
  TaskStatus,
  UserProfile,
  UserProgress,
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
  notes: string;
}

export async function createOnboardingCaseWithTasks(
  input: CreateCaseInput,
  tasks: Omit<OnboardingTask, "id" | "caseId">[],
  creatorUid: string
): Promise<string> {
  const batch = writeBatch(db);
  const caseRef = doc(collection(db, "onboarding_cases"));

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
    status,
    notes: input.notes.trim().slice(0, 1000),
    totalTasks: tasks.length,
    doneTasks: 0,
    blockedTasks: 0,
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

  await batch.commit();
  return caseRef.id;
}

export async function updateOnboardingCase(
  caseId: string,
  patch: Partial<
    Pick<
      OnboardingCase,
      "fullName" | "unit" | "contractType" | "startDate" | "tutorName" | "managerName" | "status" | "notes"
    >
  >
): Promise<void> {
  await updateDoc(doc(db, "onboarding_cases", caseId), {
    ...patch,
    updatedAt: serverTimestamp(),
  });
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
  const tasksSnap = await getDocs(collection(db, "onboarding_cases", caseId, "tasks"));
  const batch = writeBatch(db);
  tasksSnap.forEach((d) => batch.delete(d.ref));
  batch.delete(doc(db, "onboarding_cases", caseId));
  await batch.commit();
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

  const { cases, tasksByCase } = buildDemoData();
  for (const c of cases) {
    const tasks = tasksByCase[c.id] || [];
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
      status: c.status,
      notes: c.notes,
      totalTasks: tasks.length,
      doneTasks: tasks.filter((t) => t.status === "done").length,
      blockedTasks: tasks.filter((t) => t.status === "blocked").length,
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
