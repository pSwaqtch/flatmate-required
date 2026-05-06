import { NextResponse } from "next/server";
import { getAuthUser, getServerUser } from "@/lib/auth-helper";

export async function getServerAdminUser() {
  const user = await getServerUser();
  if (!user?.is_admin || user.is_banned) return null;
  return user;
}

export async function requireAdminFromRequest(req: Request) {
  const user = await getAuthUser(req);
  if (!user) {
    return {
      user: null,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  if (!user.is_admin || user.is_banned) {
    return {
      user: null,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }

  return { user, response: null };
}
