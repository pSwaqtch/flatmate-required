import { firebaseAdminAuth } from "@/lib/firebase-admin";
import { UserService } from "@/services/user.service";
import { getJwtSecretBytes } from "@/lib/jwt-secret";
import { isSupportedUniversityEmail } from "@/constants";
import { cookies } from "next/headers";
import { jwtVerify } from "jose";

export async function getAuthUser(req: Request) {
  const bearer = req.headers.get("authorization");
  const idToken = bearer?.startsWith("Bearer ") ? bearer.slice(7) : null;

  if (idToken && firebaseAdminAuth) {
    try {
      const decodedToken = await firebaseAdminAuth.verifyIdToken(idToken);

      const isPhoneAuth = decodedToken.firebase?.sign_in_provider === "phone" || !!decodedToken.phone_number;

      if (!isPhoneAuth && !isSupportedUniversityEmail(decodedToken.email)) {
        return null;
      }

      const user = await UserService.getByFirebaseUid(decodedToken.uid);
      if (user?.is_banned) return null;

      return user;
    } catch {
      // Fall through to the session-cookie path below.
    }
  }

  const sessionUid = await getServerSessionUid();
  if (!sessionUid) {
    return null;
  }

  try {
    const user = await UserService.getByFirebaseUid(sessionUid);
    if (user?.is_banned) return null;
    return user;
  } catch {
    return null;
  }
}

export async function getServerSessionUid() {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get("session")?.value;

  if (!sessionCookie) {
    return null;
  }

  try {
    const { payload } = await jwtVerify(sessionCookie, getJwtSecretBytes());
    return payload.uid && typeof payload.uid === "string" ? payload.uid : null;
  } catch (error) {
    // A stale or rotated session cookie should just behave like "not signed in".
    if (process.env.NODE_ENV !== "production") {
      console.warn("Session verification failed", error);
    }
    if (process.env.NODE_ENV !== "production") {
      const devUid = cookieStore.get("dev_session_uid")?.value;
      if (devUid) return devUid;
    }
    return null;
  }
}

export async function getServerUser() {
  const uid = await getServerSessionUid();
  if (!uid) return null;

  const user = await UserService.getByFirebaseUid(uid);
  if (user?.is_banned) return null;
  return user || null;
}
