import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, initializeRecaptchaConfig } from "firebase/auth";
import { getAnalytics, isSupported } from "firebase/analytics";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "build-placeholder",
  authDomain:
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ||
    `${process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "build-placeholder"}.firebaseapp.com`,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "build-placeholder",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "build-placeholder.appspot.com",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "0",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:0:web:build-placeholder",
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

// Initialize Firebase
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

if (process.env.NODE_ENV === "development") {
  auth.settings.appVerificationDisabledForTesting = true;
} else if (typeof window !== "undefined") {
  // Pre-warm reCAPTCHA config at startup so it's resolved before the user
  // triggers phone auth. Without this, Firebase fetches it lazily on first
  // verifyPhoneNumber call — if that fetch is slow or blocked (e.g. uBlock
  // intercepting googleapis.com), the OTP flow times out before the v2
  // fallback kicks in.
  initializeRecaptchaConfig(auth).catch(() => {});
}

// Initialize Analytics conditionally (only in browser)
let analytics;
if (typeof window !== "undefined") {
  isSupported().then((supported) => {
    if (supported) {
      analytics = getAnalytics(app);
    }
  });
}

export { app, auth, analytics };
