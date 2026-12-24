import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db } from "../firebase/config";
import type { AccessRole, UserProfile } from "../types/models";

export const BOOTSTRAP_ADMIN_EMAIL = "guilit.kaludevi@gmail.com";

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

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

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export function subscribeToAuth(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}
