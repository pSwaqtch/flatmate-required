import { NextRequest, NextResponse } from "next/server";
import { FlatmateService } from "@/services/flatmate.service";
import { getAuthUser } from "@/lib/auth-helper";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const user = await getAuthUser(req);
  const profile = await FlatmateService.getById(id, user?.id || null, Boolean(user?.is_admin));
  if (!profile) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  // Never expose phone in the public API response
  const safe = { ...profile };
  delete safe.phone;
  return NextResponse.json(safe);
}
