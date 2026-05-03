import { NextRequest, NextResponse } from "next/server";
import { FlatmateService } from "@/services/flatmate.service";
import { getAuthUser } from "@/lib/auth-helper";

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const profile = await FlatmateService.getByUserId(user.id);
    return NextResponse.json(profile || null);
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to fetch flatmate profile" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await req.json();
    const profile = await FlatmateService.upsert(user.id, body);
    return NextResponse.json(profile);
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to update flatmate profile", message: error.message }, { status: 500 });
  }
}
