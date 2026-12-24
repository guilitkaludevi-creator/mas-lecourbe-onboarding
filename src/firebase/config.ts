import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from "firebase/firestore";

export const firebaseConfig = {
  apiKey: "AIzaSyAd2ge158s1IOmc4AQMKfDffd_ZdczoZ10",
  authDomain: "mas-lecourbe-onboarding.firebaseapp.com",
  projectId: "mas-lecourbe-onboarding",
  storageBucket: "mas-lecourbe-onboarding.firebasestorage.app",
  messagingSenderId: "944623144294",
  appId: "1:944623144294:web:be33ed103c660993500ca7",
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Enable multi-tab persistent cache for offline resilience on mobile & web.
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({
    tabManager: persistentMultipleTabManager(),
  }),
});
