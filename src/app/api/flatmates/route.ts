import { NextRequest, NextResponse } from "next/server";
import { FlatmateService } from "@/services/flatmate.service";
import { getAuthUser } from "@/lib/auth-helper";

export const preferredRegion = "bom1";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const hasAuth = req.headers.get("authorization")?.startsWith("Bearer ") ?? false;
    const user = hasAuth ? await getAuthUser(req) : null;
    const limitParam = Number(searchParams.get("limit") || "50");
    const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 50) : 50;
    const filters = {
      area: searchParams.get("area") || undefined,
      budget_max: searchParams.get("budget_max") ? Number(searchParams.get("budget_max")) : undefined,
      gender: searchParams.get("gender") || undefined,
      exclude_user_id: user?.id,
      viewer_gender: user?.gender || undefined,
      limit,
    };
    const profiles = await FlatmateService.getAll(filters);
    return NextResponse.json(profiles, {
      headers: hasAuth
        ? { "Cache-Control": "private, no-store" }
        : { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=300" },
    });
  } catch {
    return NextResponse.json({ error: "Failed to fetch flatmates" }, { status: 500 });
  }
}
