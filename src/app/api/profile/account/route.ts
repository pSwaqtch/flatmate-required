import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { firebaseAdminAuth } from "@/lib/firebase-admin";
import { UserService } from "@/services/user.service";

export async function DELETE(req: NextRequest) {
  try {
    const bearer = req.headers.get("authorization");
    const idToken = bearer?.startsWith("Bearer ") ? bearer.slice(7) : null;

    if (!idToken || !firebaseAdminAuth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const decodedToken = await firebaseAdminAuth.verifyIdToken(idToken);

    await firebaseAdminAuth.deleteUser(decodedToken.uid).catch((error: unknown) => {
      const code = typeof error === "object" && error && "code" in error ? String(error.code) : "";
      if (code !== "auth/user-not-found") {
        throw error;
      }
    });

    const deletedUser = await UserService.deleteByFirebaseUid(decodedToken.uid, {
      deletion_type: "self_service",
      deleted_by_firebase_uid: decodedToken.uid,
    });

    if (!deletedUser) {
      return NextResponse.json({ error: "Account not found" }, { status: 404 });
    }

    const cookieStore = await cookies();
    cookieStore.delete("session");
    cookieStore.delete("dev_session_uid");

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE profile account error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
