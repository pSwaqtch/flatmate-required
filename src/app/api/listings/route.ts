import { getAuthUser } from "@/lib/auth-helper";
import { NextRequest, NextResponse } from "next/server";
import { ListingService } from "@/services/listing.service";
import { SecurityService } from "@/services/security.service";
import { ListingSchema } from "@/lib/validations";

export const preferredRegion = "bom1";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const hasAuth = req.headers.get("authorization")?.startsWith("Bearer ") ?? false;
    const user = hasAuth ? await getAuthUser(req) : null;
    const limitParam = Number(searchParams.get("limit") || "50");
    const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 50) : 50;
    const filters = {
      gender: searchParams.get("gender") || undefined,
      budget_max: searchParams.get("budget_max") ? Number(searchParams.get("budget_max")) : undefined,
      area: searchParams.get("area") || undefined,
      ac: searchParams.get("ac") === "true",
      veg_only: searchParams.get("veg") === "true",
      room_type: searchParams.get("room_type") || undefined,
      size: searchParams.get("size") || undefined,
      exclude_user_id: user?.id,
      limit,
    };

    // Note: Since all listings are 'has_flat' now, we don't need a type filter
    const listings = await ListingService.getAll(filters);

    return NextResponse.json(listings, {
      headers: hasAuth
        ? { "Cache-Control": "private, no-store" }
        : { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=300" },
    });
  } catch (error: unknown) {
    console.error("GET listings error:", error);
    return NextResponse.json({ error: "Failed to fetch listings" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Rate limiting: 5 listings per hour per user
    const isAllowed = await SecurityService.checkRateLimit(`create_listing:${user.id}`, 15, 3600);
    if (!isAllowed) {
      return NextResponse.json(
        { error: "Rate limit exceeded", message: "Too many listing attempts. Please try again in an hour." },
        { status: 429 }
      );
    }

    if (!user.phone || !user.phone_verified) {
      return NextResponse.json(
        { error: "Phone verification required", message: "Please verify your phone number in your profile before posting a listing." },
        { status: 403 }
      );
    }

    const body = await req.json();

    // Zod validation
    const validation = ListingSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation failed", details: validation.error.format() },
        { status: 400 }
      );
    }
    
    const validatedData = validation.data;

    // Check if user already has an active listing
    const existingListings = await ListingService.getByUserId(user.id);
    const activeListing = existingListings.find(l => l.is_active);
    if (activeListing) {
      return NextResponse.json(
        { error: "Listing limit reached", message: "You already have an active listing. Please deactivate or delete it before creating a new one." },
        { status: 400 }
      );
    }

    // Map body camelCase to snake_case for DB if using raw query in service
    const listingData = {
      type: "has_flat" as const,
      title: validatedData.title,
      description: validatedData.description,
      location_area: validatedData.locationArea,
      location_landmark: validatedData.locationLandmark,
      location_link: validatedData.locationLink || undefined,
      gender_preference: validatedData.genderPreference,
      move_in_date: validatedData.moveInDate,
      total_rent: validatedData.totalRent ?? validatedData.rentSharePerPerson,
      rent_share_per_person: validatedData.rentSharePerPerson,
      room_type: validatedData.roomType,
      size: validatedData.size,
      furnishing: validatedData.furnishing,
      deposit: validatedData.deposit,
      share_phone: validatedData.sharePhone,
      photos: validatedData.photos,
      amenities: validatedData.amenities,
      highlights: validatedData.highlights,
    };

    const newListing = await ListingService.create(user.id, listingData);
    return NextResponse.json(newListing);
  } catch (error: unknown) {
    console.error("POST listing error:", error);
    return NextResponse.json({ error: "Failed to create listing" }, { status: 500 });
  }
}
