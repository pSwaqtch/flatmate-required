import { redirect } from "next/navigation";
import { getServerUser } from "@/lib/auth-helper";
import { UserService } from "@/services/user.service";
import { ListingService } from "@/services/listing.service";
import { FlatmateService } from "@/services/flatmate.service";
import { db } from "@/lib/db";
import DashboardClient from "./dashboard-client";

export default async function DashboardPage() {
  const user = await getServerUser();

  if (!user) {
    redirect("/login");
  }

  // Fetch all user-specific data concurrently
  const [profile, myListings, myBookmarksResult, flatmateProfile] = await Promise.all([
    UserService.getById(user.id),
    ListingService.getByUserId(user.id),
    db.query(`
      SELECT l.*,
             u.full_name as poster_name,
             u.avatar_url as poster_avatar,
             u.gender as poster_gender
      FROM bookmarks b
      JOIN listings l ON b.listing_id = l.id
      JOIN users u ON u.id = l.user_id
      WHERE b.user_id = $1 AND l.is_active = true
      ORDER BY b.created_at DESC
    `, [user.id]),
    FlatmateService.getByUserId(user.id),
  ]);

  return (
    <DashboardClient
      initialProfile={profile}
      initialListings={myListings}
      initialBookmarks={myBookmarksResult.rows}
      initialFlatmateProfile={flatmateProfile}
    />
  );
}
