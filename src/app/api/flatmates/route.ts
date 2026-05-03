import { NextRequest, NextResponse } from "next/server";
import { FlatmateService } from "@/services/flatmate.service";
import { getAuthUser } from "@/lib/auth-helper";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const user = await getAuthUser(req);
    const filters = {
      area: searchParams.get("area") || undefined,
      budget_max: searchParams.get("budget_max") ? Number(searchParams.get("budget_max")) : undefined,
      gender: searchParams.get("gender") || undefined,
      exclude_user_id: user?.id,
      viewer_gender: user?.gender || undefined,
    };
    const profiles = await FlatmateService.getAll(filters);
    return NextResponse.json(profiles);
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to fetch flatmates" }, { status: 500 });
  }
}
