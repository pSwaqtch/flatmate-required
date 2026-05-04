import { db } from "@/lib/db";
import { getAuthUser } from "@/lib/auth-helper";
import { NextRequest, NextResponse } from "next/server";
import { ListingService } from "@/services/listing.service";
import { ListingSchema } from "@/lib/validations";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await getAuthUser(req);

    const listing = await ListingService.getById(id, user?.id || null);

    if (!listing) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }

    // Increment view count async
    db.query("UPDATE listings SET views_count = views_count + 1 WHERE id = $1", [id]).catch(console.error);

    return NextResponse.json(listing);
  } catch (error) {
    console.error("GET listing detail error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();

    // Handle toggle active separately
    if (typeof body.is_active === "boolean" && Object.keys(body).length === 1) {
      const toggled = await ListingService.toggleActive(id, user.id, body.is_active);
      if (!toggled) return NextResponse.json({ error: "Not found or forbidden" }, { status: 403 });
      return NextResponse.json(toggled);
    }

    const validation = ListingSchema.partial().safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation failed", details: validation.error.format() },
        { status: 400 }
      );
    }

    const updatedListing = await ListingService.update(id, user.id, body);

    if (!updatedListing) {
      return NextResponse.json({ error: "No fields to update or not found" }, { status: 400 });
    }

    return NextResponse.json(updatedListing);
  } catch (error: unknown) {
    console.error("PATCH listing error:", error);
    if (error instanceof Error && error.message.includes("Unauthorized")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await getAuthUser(req);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const success = await ListingService.softDelete(id, user.id);
    
    if (!success) {
      return NextResponse.json({ error: "Not found or forbidden" }, { status: 403 });
    }
    
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
