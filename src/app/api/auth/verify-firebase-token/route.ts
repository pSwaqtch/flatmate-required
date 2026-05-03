import { firebaseAdminAuth } from "@/lib/firebase-admin";
import { db } from "@/lib/db";
import { UserService } from "@/services/user.service";
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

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
    const phoneNumber = decodedToken.phone_number || profileData?.phone || null;

    // Enforce Nirma University email domain (only for email/google auth)
    if (!isPhoneAuth && !decodedToken.email?.endsWith("@nirmauni.ac.in")) {
      return NextResponse.json(
        { error: "Only Nirma University emails are allowed" },
        { status: 403 }
      );
    }

    console.log("Upserting user:", {
      uid: decodedToken.uid,
      email: decodedToken.email,
      name: profileData?.fullName || decodedToken.name,
      avatar: profileData?.avatarUrl || decodedToken.picture
    });

    // Upsert user in Postgres database
    try {
      const userPayload = {
        firebase_uid: decodedToken.uid,
        email: decodedToken.email || "",
        full_name: profileData?.fullName || decodedToken.name || "Nirma Student",
        avatar_url: profileData?.avatarUrl || decodedToken.picture || undefined,
        phone: phoneNumber || undefined,
        phone_verified: isPhoneAuth || !!profileData?.phoneVerified,
        gender: profileData?.gender || undefined,
        year_of_study: profileData?.year ? parseInt(profileData.year) : undefined,
        branch: profileData?.branch || undefined
      };
      
      const result = await UserService.createOrUpdate(userPayload);
      console.log("Upsert result:", result);
    } catch (dbError: any) {
      console.error("Database upsert failed:", dbError.message);
    }

    // Create session cookie
    const expiresIn = 60 * 60 * 24 * 5 * 1000; // 5 days
    const sessionCookie = await firebaseAdminAuth.createSessionCookie(idToken, { expiresIn });
    const cookieStore = await cookies();
    cookieStore.set("session", sessionCookie, { 
      maxAge: expiresIn, 
      httpOnly: true, 
      secure: process.env.NODE_ENV === "production", 
      path: "/",
      sameSite: "lax"
    });

    return NextResponse.json({ 
      success: true, 
      uid: decodedToken.uid,
      email: decodedToken.email 
    });
  } catch (error: any) {
    console.error("Error verifying Firebase token:", error);
    return NextResponse.json(
      { error: "Internal server error", message: error.message },
      { status: 500 }
    );
  }
}
