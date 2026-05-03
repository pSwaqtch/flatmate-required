import { firebaseAdminAuth } from "@/lib/firebase-admin";
import { db } from "@/lib/db";

export async function getAuthUser(req: Request) {
  const bearer = req.headers.get("authorization");
  const idToken = bearer?.startsWith("Bearer ") ? bearer.slice(7) : null;
  
  if (!idToken || !firebaseAdminAuth) {
    return null;
  }

  try {
    const decodedToken = await firebaseAdminAuth.verifyIdToken(idToken);
    if (!decodedToken.email?.endsWith("@nirmauni.ac.in")) {
      return null;
    }

    const { rows } = await db.query(
      "SELECT * FROM users WHERE firebase_uid = $1",
      [decodedToken.uid]
    );

    return rows.length > 0 ? rows[0] : null;
  } catch (error) {
    console.error("Auth helper error:", error);
    return null;
  }
}
