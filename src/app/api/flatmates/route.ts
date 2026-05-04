import { NextRequest, NextResponse } from "next/server";
import { FlatmateService } from "@/services/flatmate.service";
import { getAuthUser } from "@/lib/auth-helper";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const user = await getAuthUser(req);
    const limitParam = Number(searchParams.get("limit") || "50");
    const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 50) : 50;
    const filters = {
      area: searchParams.get("area") || undefined,
      budget_max: searchParams.get("budget_max") ? Number(searchParams.get("budget_max")) : undefined,
      gender: searchParams.get("gender") || undefined,
      exclude_user_id: user?.id,
      viewer_gender: user?.gender || undefined,
    };
    const profiles = (await FlatmateService.getAll(filters)).slice(0, limit);
    return NextResponse.json(profiles);
  } catch {
    return NextResponse.json({ error: "Failed to fetch flatmates" }, { status: 500 });
  }
}
