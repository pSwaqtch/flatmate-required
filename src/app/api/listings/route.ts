import { getAuthUser } from "@/lib/auth-helper";
import { NextRequest, NextResponse } from "next/server";
import { ListingService } from "@/services/listing.service";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const user = await getAuthUser(req);
    const filters = {
      gender: searchParams.get("gender"),
      budget_max: searchParams.get("budget_max") ? Number(searchParams.get("budget_max")) : null,
      area: searchParams.get("area"),
      ac: searchParams.get("ac") === "true",
      exclude_user_id: user?.id,
    };

    // Note: Since all listings are 'has_flat' now, we don't need a type filter
    const listings = await ListingService.getAll(filters);

    return NextResponse.json(listings);
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to fetch listings", details: JSON.stringify(error) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!user.phone || !user.phone_verified) {
      return NextResponse.json(
        { error: "Phone verification required", message: "Please verify your phone number in your profile before posting a listing." },
        { status: 403 }
      );
    }

    const body = await req.json();

    // Check if user already has an active listing
    const existingListings = await ListingService.getByUserId(user.id);
    const activeListing = existingListings.find(l => l.is_active);
    if (activeListing) {
      return NextResponse.json(
        { error: "Listing limit reached", message: "You already have an active listing. Please deactivate or delete it before creating a new one." },
        { status: 400 }
      );
    }
    
    if (!body.title || !body.locationArea) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Map body camelCase to snake_case for DB if using raw query in service
    const listingData = {
      type: "has_flat" as "has_flat",
      title: body.title,
      description: body.description,
      location_area: body.locationArea,
      location_landmark: body.locationLandmark,
      location_link: body.locationLink || null,
      gender_preference: body.genderPreference,
      move_in_date: body.moveInDate,
      total_rent: body.totalRent,
      rent_share_per_person: body.rentSharePerPerson,
      room_type: body.roomType,
      has_ac: body.hasAc,
      furnishing: body.furnishing,
      deposit: body.deposit,
      veg_only: body.vegOnly,
      photos: body.photos && body.photos.length > 0 ? body.photos : (body.imageUrl ? [body.imageUrl] : [])
    };

    const newListing = await ListingService.create(user.id, listingData);
    return NextResponse.json(newListing);
  } catch (error: any) {
    console.error("POST listing error:", error);
    return NextResponse.json({ error: "Failed to create listing", message: error.message }, { status: 500 });
  }
}
