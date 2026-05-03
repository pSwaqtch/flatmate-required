import { firebaseAdminAuth } from "@/lib/firebase-admin";
import { db } from "@/lib/db";
import { UserService } from "@/services/user.service";

export async function getAuthUser(req: Request) {
  const bearer = req.headers.get("authorization");
  const idToken = bearer?.startsWith("Bearer ") ? bearer.slice(7) : null;
  console.log("Auth Helper: Checking header", bearer?.slice(0, 20) + "...");
  
  if (!idToken || !firebaseAdminAuth) {
    console.log("Auth Helper: No token or firebase admin not init");
    return null;
  }

  try {
    const decodedToken = await firebaseAdminAuth.verifyIdToken(idToken);
    console.log("Auth Helper: Decoded Token UID", decodedToken.uid);
    console.log("Auth Helper: Decoded Token Email", decodedToken.email);
    console.log("Auth Helper: Decoded Token Provider", decodedToken.firebase?.sign_in_provider);

    const isPhoneAuth = decodedToken.firebase?.sign_in_provider === "phone" || !!decodedToken.phone_number;
    
    if (!isPhoneAuth && !decodedToken.email?.endsWith("@nirmauni.ac.in")) {
      console.log("Auth failed: Not a phone auth and not a Nirma email", decodedToken.email);
      return null;
    }

    const user = await UserService.getByFirebaseUid(decodedToken.uid);

    if (!user) {
      console.log("Auth failed: User not found in database for UID", decodedToken.uid);
    }

    return user;
  } catch (error) {
    console.error("Auth helper error:", error);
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
