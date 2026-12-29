import { getApps, initializeApp, type FirebaseApp } from "firebase/app";
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type Auth,
  type User,
} from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db, firebaseConfig } from "../firebase/config";
import type { AccessRole, UserProfile } from "../types/models";

export const BOOTSTRAP_ADMIN_EMAIL = "guilit.kaludevi@gmail.com";
export const APP_PUBLIC_URL = "https://mas-lecourbe-onboarding.web.app";

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

const PROVISIONER_APP_NAME = "admin-provisioner";

function getProvisionerAuth(): Auth {
  const existing: FirebaseApp | undefined = getApps().find((a) => a.name === PROVISIONER_APP_NAME);
  const secondaryApp = existing ?? initializeApp(firebaseConfig, PROVISIONER_APP_NAME);
  return getAuth(secondaryApp);
}

export function isBootstrapAdmin(user: User | null): boolean {
  if (!user || !user.email) return false;
  return user.email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL && user.emailVerified;
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const ref = doc(db, "users", user.uid);
  const snap = await getDoc(ref);

  if (snap.exists()) {
    return snap.data() as UserProfile;
  }

  const defaultRole: AccessRole = isBootstrapAdmin(user) ? "admin" : "nouvel_arrivant";
  const profile: UserProfile = {
    uid: user.uid,
    displayName: (user.displayName || user.email?.split("@")[0] || "Utilisateur").slice(0, 80),
    email: user.email || "",
    ...(user.photoURL ? { photoURL: user.photoURL } : {}),
    accessRole: defaultRole,
    intervenantDepartment: "",
    jobRoleId: "as-aes-amp",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await setDoc(ref, profile);
  return profile;
}

export async function signInWithGoogle(): Promise<UserProfile> {
  const result = await signInWithPopup(auth, googleProvider);
  return ensureUserProfile(result.user);
}

export async function signInWithEmail(email: string, password: string): Promise<UserProfile> {
  const result = await signInWithEmailAndPassword(auth, email.trim(), password);
  return ensureUserProfile(result.user);
}

export async function registerWithEmail(
  email: string,
  password: string,
  displayName: string
): Promise<UserProfile> {
  const cleanName = displayName.trim().slice(0, 80);
  const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (cleanName) {
    await updateProfile(result.user, { displayName: cleanName });
  }
  return ensureUserProfile(result.user);
}

export function generateTempPassword(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const bytes = new Uint8Array(6);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  const p1 = Array.from(bytes.slice(0, 4), (b) => alphabet[b % alphabet.length]).join("");
  const p2 = Array.from(bytes.slice(4, 6), (b) => alphabet[b % alphabet.length]).join("");
  return `Mas-${p1}-${p2}!`;
}

/**
 * Provisions a newcomer Firebase Auth account via a secondary Firebase App instance
 * so the currently signed-in admin/cadre is never signed out.
 * Never persists plaintext passwords in Firestore or localStorage.
 */
export async function provisionNewcomerAccount(params: {
  email: string;
  password: string;
  displayName: string;
  jobRoleId: string;
}): Promise<{ uid: string; email: string }> {
  const cleanEmail = params.email.trim().toLowerCase();
  const cleanName = params.displayName.trim().slice(0, 80) || cleanEmail.split("@")[0] || "Nouvel arrivant";
  if (!cleanEmail || !cleanEmail.includes("@")) {
    throw new Error("Veuillez renseigner une adresse email valide.");
  }
  if (!params.password || params.password.length < 6) {
    throw new Error("Le mot de passe temporaire doit contenir au moins 6 caractères.");
  }

  const secondaryAuth = getProvisionerAuth();
  try {
    const cred = await createUserWithEmailAndPassword(secondaryAuth, cleanEmail, params.password);
    if (cleanName) {
      await updateProfile(cred.user, { displayName: cleanName }).catch(() => { });
    }
    const newUid = cred.user.uid;

    // Immediately create the user profile with primary authenticated admin/cadre session
    await setDoc(doc(db, "users", newUid), {
      uid: newUid,
      displayName: cleanName,
      email: cleanEmail,
      accessRole: "nouvel_arrivant" as AccessRole,
      intervenantDepartment: "",
      jobRoleId: (params.jobRoleId || "as-aes-amp").slice(0, 64),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return { uid: newUid, email: cleanEmail };
  } catch (err: unknown) {
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? String((err as { code?: unknown }).code)
        : "";
    if (code === "auth/email-already-in-use") {
      throw new Error(
        "Un compte existe déjà avec cet email. Vous pouvez lui envoyer un lien de réinitialisation de mot de passe."
      );
    }
    if (code === "auth/invalid-email") {
      throw new Error("Format d'adresse email invalide.");
    }
    if (code === "auth/weak-password") {
      throw new Error("Mot de passe trop faible (minimum 6 caractères).");
    }
    throw err instanceof Error ? err : new Error("Impossible de créer le compte accueilli.");
  } finally {
    await signOut(secondaryAuth).catch(() => { });
  }
}

export async function sendNewcomerPasswordReset(email: string): Promise<void> {
  const cleanEmail = email.trim();
  if (!cleanEmail) throw new Error("Aucune adresse email renseignée.");
  await sendPasswordResetEmail(auth, cleanEmail);
}

export function buildWelcomeEmailDraft(params: {
  fullName: string;
  email: string;
  password?: string;
  startDate: string;
  arrivalTime?: string;
  meetingPoint?: string;
  appUrl?: string;
}): { subject: string; body: string; mailtoUrl: string } {
  const url = params.appUrl || APP_PUBLIC_URL;
  const formattedDate = (() => {
    const d = new Date(`${params.startDate}T12:00:00`);
    return Number.isNaN(d.getTime())
      ? params.startDate
      : d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  })();

  const subject = "Bienvenue à la MAS Centre Lecourbe — Vos accès d'accueil";
  const lines = [
    `Bonjour ${params.fullName.replace(/\s*\(Démo\)/i, "")},`,
    "",
    "Nous sommes ravis de vous accueillir prochainement à la MAS Paul de Magallon (Pôle Adulte Centre Lecourbe).",
    "",
    `Votre espace personnel d'intégration est prêt : ${url}`,
    "",
    "Vos identifiants de connexion :",
    `• Identifiant (email) : ${params.email}`,
    ...(params.password
      ? [`• Mot de passe temporaire : ${params.password}`, "(Vous pourrez le modifier via « Mot de passe oublié » si vous le souhaitez.)"]
      : ["• Mot de passe : celui que vous avez déjà choisi (ou cliquez sur « Mot de passe oublié »)."]),
    "",
    "Rappel de votre arrivée :",
    `• Date : ${formattedDate}${params.arrivalTime ? ` à ${params.arrivalTime}` : ""}`,
    ...(params.meetingPoint ? [`• Point de rendez-vous : ${params.meetingPoint}`] : []),
    "",
    "Dans cet espace, vous retrouverez qui vous accueille, votre repas, vos rendez-vous, vos missions d'arrivée, l'avancement des préparatifs et des quiz de découverte ainsi que le plan 3D de l'établissement.",
    "",
    "À très bientôt,",
    "L'équipe d'encadrement — MAS Centre Lecourbe",
  ];
  const body = lines.join("\n");
  const mailtoUrl = `mailto:${encodeURIComponent(params.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  return { subject, body, mailtoUrl };
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export function subscribeToAuth(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}
