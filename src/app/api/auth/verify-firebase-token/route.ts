import { firebaseAdminAuth } from "@/lib/firebase-admin";
import { UserService } from "@/services/user.service";
import { NextRequest, NextResponse } from "next/server";
import { SignJWT } from "jose";
import { getJwtSecretBytes } from "@/lib/jwt-secret";
import { isSupportedUniversityEmail } from "@/constants";

export async function POST(req: NextRequest) {
  try {
    const { idToken, profileData } = await req.json();

    if (!idToken) {
      return NextResponse.json({ error: "Missing ID token" }, { status: 400 });
    }

    if (!firebaseAdminAuth) {
      return NextResponse.json(
        { error: "Firebase Admin not initialized. Please check environment variables." },
        { status: 500 }
      );
    }

    const decodedToken = await firebaseAdminAuth.verifyIdToken(idToken);
    
    // Check if sign-in was via phone
    const isPhoneAuth = decodedToken.firebase?.sign_in_provider === "phone" || !!decodedToken.phone_number;
    const phoneNumber = decodedToken.phone_number || null;

    // Enforce supported university email domains (only for email/google auth)
    if (!isPhoneAuth && !isSupportedUniversityEmail(decodedToken.email)) {
      return NextResponse.json(
        { error: "Only supported university emails are allowed" },
        { status: 403 }
      );
    }

    // Require email verification for email/password sign-ins
    if (decodedToken.firebase?.sign_in_provider === "password" && !decodedToken.email_verified) {
      return NextResponse.json(
        { error: "Please verify your email before signing in." },
        { status: 403 }
      );
    }

    // Upsert user in Postgres database
    try {
      const userPayload = {
        firebase_uid: decodedToken.uid,
        email: decodedToken.email || "",
        full_name: profileData?.fullName || decodedToken.name || "Student",
        avatar_url: profileData?.avatarUrl || decodedToken.picture || undefined,
        phone: phoneNumber || undefined,
        phone_verified: isPhoneAuth,
        email_verified_flag: !!decodedToken.email_verified,
        gender: profileData?.gender || undefined,
        year_of_study: profileData?.year ? parseInt(profileData.year) : undefined,
        branch: profileData?.branch || undefined
      };
      
      const user = await UserService.createOrUpdate(userPayload);
      if (user.is_banned) {
        return NextResponse.json({ error: "This account has been banned" }, { status: 403 });
      }
    } catch (dbError: unknown) {
      console.error("Database upsert failed:", dbError instanceof Error ? dbError.message : dbError);
      return NextResponse.json({ error: "Could not create your session. Please try again." }, { status: 500 });
    }

    // Create session cookie using jose
    const expiresIn = 60 * 60 * 24 * 5; // 5 days in seconds
    const sessionCookie = await new SignJWT({ uid: decodedToken.uid })
      .setProtectedHeader({ alg: "HS256" })
      .setExpirationTime("5d")
      .setIssuedAt()
      .sign(getJwtSecretBytes());

    const response = NextResponse.json({ 
      success: true, 
      uid: decodedToken.uid,
      email: decodedToken.email 
    });

    response.cookies.set("session", sessionCookie, {
      maxAge: expiresIn, 
      httpOnly: true, 
      secure: process.env.NODE_ENV === "production", 
      path: "/",
      sameSite: "lax"
    });

    return response;
  } catch (error: unknown) {
    console.error("Error verifying Firebase token:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
