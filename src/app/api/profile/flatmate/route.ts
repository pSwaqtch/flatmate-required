import { NextRequest, NextResponse } from "next/server";
import { FlatmateService } from "@/services/flatmate.service";
import { getAuthUser } from "@/lib/auth-helper";
import { SecurityService } from "@/services/security.service";
import { FlatmateProfileSchema } from "@/lib/validations";

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unknown error";
}

export const preferredRegion = "bom1";

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const profile = await FlatmateService.getByUserId(user.id);
    return NextResponse.json(profile || null);
  } catch {
    return NextResponse.json({ error: "Failed to fetch flatmate profile" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    // Rate limiting: 50 updates per 10 minutes for active testing
    const isAllowed = await SecurityService.checkRateLimit(`update_flatmate:${user.id}`, 50, 600);
    if (!isAllowed) {
      return NextResponse.json(
        { error: "Rate limit exceeded", message: "You are updating your profile too frequently. Please wait a few minutes." },
        { status: 429 }
      );
    }

    const body = await req.json();

    // Zod validation
    const validation = FlatmateProfileSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation failed", details: validation.error.format() },
        { status: 400 }
      );
    }

    const profile = await FlatmateService.upsert(user.id, validation.data);
    return NextResponse.json(profile);
  } catch (error: unknown) {
    return NextResponse.json({ error: "Failed to update flatmate profile", message: getErrorMessage(error) }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    await FlatmateService.deleteByUserId(user.id);
    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    return NextResponse.json({ error: "Failed to delete flatmate profile", message: getErrorMessage(error) }, { status: 500 });
  }
}
