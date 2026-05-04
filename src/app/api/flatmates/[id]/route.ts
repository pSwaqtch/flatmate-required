import { NextRequest, NextResponse } from "next/server";
import { FlatmateService } from "@/services/flatmate.service";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const profile = await FlatmateService.getById(id);
  if (!profile) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  // Never expose phone in the public API response
  const { phone: _phone, ...safe } = profile as any;
  return NextResponse.json(safe);
}
