import { getAuthUser } from "@/lib/auth-helper";
import { NextRequest, NextResponse } from "next/server";
import { ListingService } from "@/services/listing.service";

export const preferredRegion = "bom1";

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const listings = await ListingService.getByUserId(user.id);
    return NextResponse.json(listings);
  } catch (error) {
    console.error("GET user listings error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
