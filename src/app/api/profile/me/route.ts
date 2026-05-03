import { db } from "@/lib/db";
import { getAuthUser } from "@/lib/auth-helper";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    return NextResponse.json(user);
  } catch (error) {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const updateableFields = ["full_name", "gender", "year_of_study", "branch", "bio", "avatar_url", "phone"];
    const fieldsToUpdate: string[] = [];
    const paramsValues: any[] = [user.id];

    for (const field of updateableFields) {
      if (body[field] !== undefined) {
        paramsValues.push(body[field]);
        fieldsToUpdate.push(`${field} = $${paramsValues.length}`);
      }
    }

    if (fieldsToUpdate.length === 0) {
      return NextResponse.json({ error: "No fields to update" }, { status: 400 });
    }

    const sql = `
      UPDATE users 
      SET ${fieldsToUpdate.join(", ")}, updated_at = now()
      WHERE id = $1
      RETURNING *
    `;

    const { rows } = await db.query(sql, paramsValues);
    return NextResponse.json(rows[0]);
  } catch (error: any) {
    console.error("PATCH profile error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
