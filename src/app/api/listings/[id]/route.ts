import { db } from "@/lib/db";
import { getAuthUser } from "@/lib/auth-helper";
import { NextRequest, NextResponse } from "next/server";
import { ListingService } from "@/services/listing.service";
import { ListingSchema } from "@/lib/validations";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await getAuthUser(req);

    const listing = await ListingService.getById(id, user?.id || null, Boolean(user?.is_admin));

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
    const normalized = {
      ...body,
      locationArea: body.location_area,
      locationLandmark: body.location_landmark,
      locationLink: body.location_link,
      genderPreference: body.gender_preference,
      moveInDate: body.move_in_date ?? undefined,
      totalRent: body.total_rent ?? undefined,
      rentSharePerPerson: body.rent_share_per_person ?? undefined,
      size: body.size,
      roomType: body.room_type,
      sharePhone: body.share_phone,
      deposit: body.deposit ?? undefined,
    };

    // Handle toggle active separately
    if (typeof body.is_active === "boolean" && Object.keys(body).length === 1) {
      if (body.is_active && !user.is_admin) {
        const activeCountRes = await db.query(
          "SELECT COUNT(*)::int AS active_count FROM listings WHERE user_id = $1 AND id <> $2 AND is_active = true",
          [user.id, id]
        );
        if (Number(activeCountRes.rows[0]?.active_count || 0) > 0) {
          return NextResponse.json(
            { error: "Pause other listings first", message: "You can resume this listing only when all other listings are paused." },
            { status: 400 }
          );
        }
      }

      const toggled = await ListingService.toggleActive(id, user.id, body.is_active, Boolean(user.is_admin));
      if (!toggled) return NextResponse.json({ error: "Not found or forbidden" }, { status: 403 });
      return NextResponse.json(toggled);
    }

    const validation = ListingSchema.partial().safeParse(normalized);
    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation failed", details: validation.error.format() },
        { status: 400 }
      );
    }

    const updatedListing = await ListingService.update(id, user.id, body, Boolean(user.is_admin));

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

    const success = await ListingService.deleteById(id, user.id);
    
    if (!success) {
      return NextResponse.json({ error: "Not found or forbidden" }, { status: 403 });
    }
    
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
