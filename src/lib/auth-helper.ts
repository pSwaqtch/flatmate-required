import { firebaseAdminAuth } from "@/lib/firebase-admin";
import { UserService } from "@/services/user.service";

export async function getAuthUser(req: Request) {
  const bearer = req.headers.get("authorization");
  const idToken = bearer?.startsWith("Bearer ") ? bearer.slice(7) : null;
  
  if (!idToken || !firebaseAdminAuth) {
    return null;
  }

  try {
    const decodedToken = await firebaseAdminAuth.verifyIdToken(idToken);

    const isPhoneAuth = decodedToken.firebase?.sign_in_provider === "phone" || !!decodedToken.phone_number;
    
    if (!isPhoneAuth && !decodedToken.email?.endsWith("@nirmauni.ac.in")) {
      return null;
    }

    const user = await UserService.getByFirebaseUid(decodedToken.uid);

    return user;
  } catch {
    return null;
  }
}

import { cookies } from "next/headers";
import { jwtVerify } from "jose";

export async function getServerUser() {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get("session")?.value;

  if (!sessionCookie) {
    return null;
  }

  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET || "fallback_super_secret_jwt_key_for_development_only");
    const { payload } = await jwtVerify(sessionCookie, secret);
    
    if (!payload.uid || typeof payload.uid !== "string") {
      return null;
    }

    const user = await UserService.getByFirebaseUid(payload.uid);
    return user || null;
  } catch (error) {
    console.error("Session verification failed", error);
    return null;
  }
}
