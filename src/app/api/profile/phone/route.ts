import { NextRequest, NextResponse } from "next/server";
import { firebaseAdminAuth } from "@/lib/firebase-admin";
import { UserService } from "@/services/user.service";
import { SecurityService } from "@/services/security.service";
import { isSupportedUniversityEmail } from "@/constants";

export async function POST(req: NextRequest) {
  try {
    const bearer = req.headers.get("authorization");
    const idToken = bearer?.startsWith("Bearer ") ? bearer.slice(7) : null;

    if (!idToken || !firebaseAdminAuth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const decodedToken = await firebaseAdminAuth.verifyIdToken(idToken);
    const user = await UserService.getByFirebaseUid(decodedToken.uid);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!isSupportedUniversityEmail(decodedToken.email)) {
      return NextResponse.json({ error: "Only supported university emails are allowed" }, { status: 403 });
    }

    if (!decodedToken.phone_number) {
      return NextResponse.json({ error: "Verified phone number not found on Firebase token" }, { status: 400 });
    }

    const isAllowed = await SecurityService.checkRateLimit(`verify_phone:${user.id}`, 5, 600);
    if (!isAllowed) {
      return NextResponse.json(
        { error: "Rate limit exceeded", message: "Too many verification attempts. Please wait a few minutes." },
        { status: 429 }
      );
    }

    const updatedUser = await UserService.update(user.id, {
      phone: decodedToken.phone_number,
      phone_verified: true,
    });

    return NextResponse.json(updatedUser);
  } catch (error) {
    console.error("POST profile phone error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
