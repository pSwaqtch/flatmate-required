import { getAuthUser } from "@/lib/auth-helper";
import { NextRequest, NextResponse } from "next/server";
import { UserService } from "@/services/user.service";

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
    
    // Whitelist fields to avoid unwanted updates
    const updateableFields = ["full_name", "gender", "year_of_study", "branch", "bio", "avatar_url", "phone"];
    const updates: any = {};
    
    for (const field of updateableFields) {
      if (body[field] !== undefined) {
        updates[field] = body[field];
      }
    }

    const updatedUser = await UserService.update(user.id, updates);
    return NextResponse.json(updatedUser);
  } catch (error: any) {
    console.error("PATCH profile error:", error);
    if (error.message === "No fields to update") {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
