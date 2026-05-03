import { db } from "@/lib/db";
import { getAuthUser } from "@/lib/auth-helper";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const filters: string[] = ["l.is_active = true"];
    const params: any[] = [];
    
    // Type Filter
    const type = searchParams.get("type");
    if (type) {
      params.push(type);
      filters.push(`l.type = $${params.length}`);
    }

    // Gender Filter
    const gender = searchParams.get("gender");
    if (gender) {
      params.push(gender);
      filters.push(`l.gender_preference IN ($${params.length}, 'any')`);
    }

    // Budget Filter
    const budgetMax = searchParams.get("budget_max");
    if (budgetMax) {
      params.push(Number(budgetMax));
      filters.push(`(l.rent_share_per_person <= $${params.length} OR l.budget_max <= $${params.length})`);
    }

    // Area Filter
    const area = searchParams.get("area");
    if (area) {
      params.push(`%${area}%`);
      filters.push(`l.location_area ILIKE $${params.length}`);
    }

    const sql = `
      SELECT l.*, u.full_name as poster_name, u.avatar_url as poster_avatar, u.gender as poster_gender
      FROM listings l
      JOIN users u ON u.id = l.user_id
      WHERE ${filters.join(" AND ")} AND u.is_banned = false
      ORDER BY l.created_at DESC
      LIMIT 50
    `;
    
    const { rows } = await db.query(sql, params);
    
    // Anonymize contact info if not requested specifically in details
    const sanitizedRows = rows.map(row => ({
      ...row,
      broker_phone: null, // Only visible in details for auth users
    }));

    return NextResponse.json(sanitizedRows);
  } catch (error: any) {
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

    // Mandatory Phone Verification Check
    if (!user.phone || !user.phone_verified) {
      return NextResponse.json(
        { error: "Phone verification required", message: "Please verify your phone number in your profile before posting a listing." },
        { status: 403 }
      );
    }

    const body = await req.json();
    
    // Basic validation
    if (!body.type || !body.title || !body.locationArea) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const sql = `
      INSERT INTO listings (
        user_id, type, title, description, location_area, location_landmark, 
        gender_preference, move_in_date, total_rent, rent_share_per_person,
        room_type, has_ac, furnishing, facilities, deposit, veg_only,
        budget_min, budget_max, preferred_areas, photos
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20)
      RETURNING *
    `;

    const { rows } = await db.query(sql, [
      user.id,
      body.type,
      body.title,
      body.description || null,
      body.locationArea,
      body.locationLandmark || null,
      body.genderPreference || "any",
      body.moveInDate || null,
      body.totalRent || null,
      body.rentSharePerPerson || null,
      body.roomType || null,
      body.hasAc || false,
      body.furnishing || null,
      JSON.stringify(body.facilities || []),
      body.deposit || null,
      body.vegOnly || false,
      body.budgetMin || null,
      body.budgetMax || null,
      body.preferredAreas || [],
      body.imageUrl ? [body.imageUrl] : []
    ]);

    return NextResponse.json(rows[0]);
  } catch (error: any) {
    console.error("POST listing error:", error);
    return NextResponse.json({ error: "Failed to create listing", message: error.message }, { status: 500 });
  }
}
