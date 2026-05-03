import { firebaseAdminAuth } from "@/lib/firebase-admin";
import { db } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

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

    // Upsert user in Postgres database
    try {
      await db.query(
        `INSERT INTO users (firebase_uid, full_name, email, email_verified, phone, phone_verified, gender, year_of_study, branch, avatar_url)
         VALUES ($1, $2, $3, CASE WHEN $4 THEN now() ELSE null END, $5, $6, $7, $8, $9, $10)
         ON CONFLICT (firebase_uid) DO UPDATE SET
           full_name = COALESCE(EXCLUDED.full_name, users.full_name),
           email = COALESCE(EXCLUDED.email, users.email),
           email_verified = COALESCE(EXCLUDED.email_verified, users.email_verified),
           phone = COALESCE(EXCLUDED.phone, users.phone),
           phone_verified = COALESCE(EXCLUDED.phone_verified, users.phone_verified),
           gender = COALESCE(EXCLUDED.gender, users.gender),
           year_of_study = COALESCE(EXCLUDED.year_of_study, users.year_of_study),
           branch = COALESCE(EXCLUDED.branch, users.branch),
           avatar_url = COALESCE(EXCLUDED.avatar_url, users.avatar_url),
           updated_at = now()
         RETURNING id`,
        [
          decodedToken.uid,
          profileData?.fullName || decodedToken.name || decodedToken.email?.split("@")[0] || "User",
          decodedToken.email || null,
          decodedToken.email_verified || false,
          phoneNumber,
          isPhoneAuth || !!profileData?.phoneVerified,
          profileData?.gender || null,
          profileData?.year ? parseInt(profileData.year) : null,
          profileData?.branch || null,
          profileData?.avatarUrl || decodedToken.picture || null
        ]
      );
    } catch (dbError: any) {
      console.warn("Database upsert skipped or failed:", dbError.message);
      // We don't fail the login if the DB is not ready yet, but we log it.
    }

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
