import { getAuthUser } from "@/lib/auth-helper";
import { NextRequest, NextResponse } from "next/server";
import { UserService } from "@/services/user.service";
import { SecurityService } from "@/services/security.service";
import { ProfileSchema } from "@/lib/validations";

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    return NextResponse.json(user);
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Rate limiting: 5 updates per 10 minutes
    const isAllowed = await SecurityService.checkRateLimit(`update_profile:${user.id}`, 5, 600);
    if (!isAllowed) {
      return NextResponse.json(
        { error: "Rate limit exceeded", message: "You are updating your profile too frequently. Please wait a few minutes." },
        { status: 429 }
      );
    }

    const body = await req.json();

    // Zod validation
    const validation = ProfileSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation failed", details: validation.error.format() },
        { status: 400 }
      );
    }
    
    const updates = validation.data;

    const updatedUser = await UserService.update(user.id, updates);
    return NextResponse.json(updatedUser);
  } catch (error: unknown) {
    console.error("PATCH profile error:", error);
    if (error instanceof Error && error.message === "No fields to update") {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
