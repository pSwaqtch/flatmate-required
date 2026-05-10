import test from "node:test";
import assert from "node:assert/strict";
import { formatFirebasePhoneAuthError } from "./firebase-phone-auth.ts";

test("formatFirebasePhoneAuthError explains the hostname mismatch with the current host", () => {
  const error = {
    code: "auth/captcha-check-failed",
    message: "CAPTCHA_CHECK_FAILED : Hostname match not found",
  };

  assert.equal(
    formatFirebasePhoneAuthError(error, "ff-debug-service-frontend-abc123-uc.a.run.app"),
    "Firebase rejected the current host for phone authentication. Add this host to Firebase Authentication > Settings > Authorized domains, then try again. Current host: ff-debug-service-frontend-abc123-uc.a.run.app.",
  );
});

test("formatFirebasePhoneAuthError keeps the generic captcha guidance for other captcha failures", () => {
  const error = {
    code: "auth/captcha-check-failed",
    message: "reCAPTCHA verification failed",
  };

  assert.equal(
    formatFirebasePhoneAuthError(error, "localhost:3000"),
    "reCAPTCHA verification failed. If this is a hosted test build, add the current host to Firebase authorized domains.",
  );
});

