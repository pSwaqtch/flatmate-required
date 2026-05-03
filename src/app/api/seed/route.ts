import { db } from "@/lib/db";
import { NextResponse } from "next/server";

export async function POST() {
  try {
    // Only allow in development
    if (process.env.NODE_ENV === "production") {
      return NextResponse.json({ error: "Not allowed in production" }, { status: 403 });
    }

    // 1. Create a dummy user if none exists
    const userResult = await db.query(`
      INSERT INTO users (full_name, email, phone, phone_verified, gender, year_of_study, branch)
      VALUES 
        ('Aryan Sharma', 'aryan@nirmauni.ac.in', '+919429856124', true, 'male', 3, 'Computer Science'),
        ('Ishani Patel', 'ishani@nirmauni.ac.in', '+919876543210', true, 'female', 2, 'Information Technology')
      ON CONFLICT (email) DO UPDATE SET full_name = EXCLUDED.full_name
      RETURNING id, full_name
    `);

    const users = userResult.rows;

    // 2. Create sample listings
    await db.query(`
      INSERT INTO listings (
        user_id, type, title, description, location_area, location_landmark, 
        gender_preference, total_rent, rent_share_per_person, room_type, 
        has_ac, furnishing, veg_only, move_in_date
      )
      VALUES 
        ($1, 'has_flat', 'Spacious 2BHK in Gota', 'Looking for a chill flatmate. AC included, fully furnished.', 'Gota', 'Near Satyamev Royal', 'male', 14000, 7000, 'private', true, 'furnished', true, now() + interval '10 days'),
        ($1, 'has_flat', 'Shared Room in SG Road', 'Flat is near Nirma. Looking for one person to share a big room.', 'SG Road', 'Near Nirma University', 'male', 10000, 5000, 'shared', false, 'semi_furnished', false, now() + interval '5 days'),
        ($2, 'looking_for_flat', 'Looking for 3BHK for girls group', 'We are 3 girls looking for a flat in Adalaj or Gota. Budget 10k-12k per person.', 'Adalaj', 'Anywhere near highway', 'female', null, null, 'private', true, 'semi_furnished', true, now() + interval '15 days')
      ON CONFLICT DO NOTHING
    `, [users[0].id, users[1].id]);

    return NextResponse.json({ success: true, message: "Sample data seeded successfully" });
  } catch (error: any) {
    console.error("Seed error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
