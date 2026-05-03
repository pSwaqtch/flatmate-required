import { db } from "@/lib/db";
import { getAuthUser } from "@/lib/auth-helper";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { rows } = await db.query(
      "SELECT * FROM listings WHERE user_id = $1 ORDER BY created_at DESC",
      [user.id]
    );

    return NextResponse.json(rows);
  } catch (error) {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
