type FirebaseAuthErrorLike = {
  code?: string;
  message?: string;
};

const PHONE_AUTH_HINT =
  "Firebase rejected the current host for phone authentication. Add this host to Firebase Authentication > Settings > Authorized domains, then try again.";

export function formatFirebasePhoneAuthError(error: unknown, currentHost?: string) {
  const fallback = error instanceof Error && error.message ? error.message : "Could not send verification code.";
  const code = (error as FirebaseAuthErrorLike | null)?.code;
  const message = (error as FirebaseAuthErrorLike | null)?.message?.toLowerCase() || "";

  if (code === "auth/invalid-phone-number") return "Please enter a valid phone number.";
  if (code === "auth/quota-exceeded") return "OTP sending is temporarily limited. Try again later.";
  if (code === "auth/too-many-requests") return "Too many attempts. Please wait and try again.";
  if (code === "auth/code-expired") return "The code expired. Request a new OTP.";
  if (code === "auth/invalid-verification-code") return "The OTP is invalid. Try again.";
  if (code === "auth/credential-already-in-use") return "This phone number is already linked to another account.";
  if (code === "auth/captcha-check-failed") {
    if (message.includes("hostname match not found") || message.includes("non-whitelisted domain")) {
      return currentHost ? `${PHONE_AUTH_HINT} Current host: ${currentHost}.` : PHONE_AUTH_HINT;
    }

    return "reCAPTCHA verification failed. If this is a hosted test build, add the current host to Firebase authorized domains.";
  }

  return fallback;
}
