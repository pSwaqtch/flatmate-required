import { NextRequest, NextResponse } from "next/server";
import { firebaseAdminAuth } from "@/lib/firebase-admin";
import { isSupportedUniversityEmail } from "@/constants";

export async function POST(req: NextRequest) {
  let email = "";
  const isDevelopment = process.env.NODE_ENV !== "production";

  try {
    const body = (await req.json().catch(() => null)) as { email?: string } | null;
    email = body?.email?.trim().toLowerCase() || "";

    if (!email) {
      return NextResponse.json({ error: "Missing email" }, { status: 400 });
    }

    if (!isSupportedUniversityEmail(email)) {
      return NextResponse.json({ error: "Please use your university email address." }, { status: 400 });
    }

    const hasServiceAccount = Boolean(process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY);
    if (!firebaseAdminAuth || !hasServiceAccount) {
      return NextResponse.json(
        {
          error: isDevelopment
            ? "Firebase Admin is not configured. Set FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY."
            : "Could not verify this email right now.",
        },
        { status: 500 }
      );
    }

    const user = await firebaseAdminAuth.getUserByEmail(email);
    const providers = user.providerData
      .map((provider) => provider.providerId)
      .filter((providerId): providerId is string => Boolean(providerId));

    return NextResponse.json({
      exists: true,
      providers,
      email,
    });
  } catch (error) {
    const err = error as { code?: string; message?: string };
    if (err.code === "auth/user-not-found") {
      return NextResponse.json({ exists: false, email }, { status: 200 });
    }
    console.error("POST auth lookup email error:", error);
    return NextResponse.json(
      { error: isDevelopment ? err.message || "Internal server error" : "Could not verify this email right now." },
      { status: 500 }
    );
  }
}
