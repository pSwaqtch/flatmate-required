import { db } from "@/lib/db";
import { NextResponse } from "next/server";

export async function POST() {
  try {
    if (process.env.NODE_ENV === "production") {
      return NextResponse.json({ error: "Not allowed in production" }, { status: 403 });
    }

    // 0. Clean up existing seed data
    await db.query("TRUNCATE users, listings, bookmarks, flatmate_profiles CASCADE");

    const areas = ["Gota", "Chandkheda", "Adalaj", "Sola", "SG Road", "Vaishnodevi Circle", "Zundal", "Tragad"];
    const landmarks = ["Near Satyamev Royal", "ICB City", "Shantigram", "Nirma University", "Gota Bridge", "Applewoods"];
    const branches = ["Computer Science", "Information Technology", "Mechanical Engineering", "Civil Engineering", "Chemical Engineering", "Electrical Engineering"];
    const images = [
      "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?q=80&w=2070",
      "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?q=80&w=2070",
      "https://images.unsplash.com/photo-1493809842364-78817add7ffb?q=80&w=2070",
      "https://images.unsplash.com/photo-1536376074432-bf1340112449?q=80&w=2070",
      "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?q=80&w=2070",
      "https://images.unsplash.com/photo-1554995207-c18c203602cb?q=80&w=2070",
    ];

    const avatars = [
      "https://api.dicebear.com/7.x/avataaars/svg?seed=Felix",
      "https://api.dicebear.com/7.x/avataaars/svg?seed=Aneka",
      "https://api.dicebear.com/7.x/avataaars/svg?seed=Raj",
      "https://api.dicebear.com/7.x/avataaars/svg?seed=Priya",
      "https://api.dicebear.com/7.x/avataaars/svg?seed=Arjun",
      "https://api.dicebear.com/7.x/avataaars/svg?seed=Neha",
      "https://api.dicebear.com/7.x/avataaars/svg?seed=Dev",
      "https://api.dicebear.com/7.x/avataaars/svg?seed=Meera",
    ];

    const names = [
      { name: "Arjun Mehta", gender: "male" },
      { name: "Priya Shah", gender: "female" },
      { name: "Dev Patel", gender: "male" },
      { name: "Neha Joshi", gender: "female" },
      { name: "Raj Thakkar", gender: "male" },
      { name: "Aneka Verma", gender: "female" },
      { name: "Felix D'Souza", gender: "male" },
      { name: "Meera Iyer", gender: "female" },
    ];

    // 1. Create 8 seed users
    const users: string[] = [];
    for (let i = 0; i < 8; i++) {
      const { name, gender } = names[i];
      const res = await db.query(
        `INSERT INTO users (full_name, email, phone, phone_verified, gender, year_of_study, branch, avatar_url, firebase_uid)
         VALUES ($1, $2, $3, true, $4, $5, $6, $7, $8)
         ON CONFLICT (email) DO UPDATE SET full_name = EXCLUDED.full_name, avatar_url = EXCLUDED.avatar_url
         RETURNING id`,
        [
          name,
          `seed${i + 1}@nirmauni.ac.in`,
          `+9190000000${String(i).padStart(2, "0")}`,
          gender,
          (i % 4) + 1,
          branches[i % branches.length],
          avatars[i],
          `seed_user_${i + 1}`,
        ]
      );
      users.push(res.rows[0].id);
    }

    // 2. First 5 users get flat listings (15 total, 3 per user)
    let listingsCount = 0;
    for (let i = 0; i < 15; i++) {
      const userId = users[i % 5];
      const area = areas[i % areas.length];
      const landmark = landmarks[i % landmarks.length];
      const rent = 5000 + Math.round(Math.random() * 8000);
      const genderPref = ["any", "male", "female", "any"][i % 4];
      const res = await db.query(
        `INSERT INTO listings (
          user_id, type, title, description, location_area, location_landmark, location_link,
          gender_preference, total_rent, rent_share_per_person, room_type,
          has_ac, furnishing, veg_only, move_in_date, photos
        )
        VALUES ($1,'has_flat',$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,now() + interval '${i * 3} days',$14)
        ON CONFLICT DO NOTHING
        RETURNING id`,
        [
          userId,
          `${i % 2 === 0 ? "Cozy" : "Spacious"} room in ${area} – ${landmark}`,
          `Fully verified Nirma student posting this flat. Great connectivity to campus. Listing #${i + 1}.`,
          area,
          landmark,
          `https://www.google.com/maps?q=${23.1 + (i * 0.01)},${72.5 + (i * 0.01)}`, // Mock coordinates
          genderPref,
          rent * 2,
          rent,
          i % 2 === 0 ? "private" : "shared",
          i % 3 === 0,
          i % 2 === 0 ? "furnished" : "semi_furnished",
          i % 2 === 0,
          [images[i % images.length], images[(i + 1) % images.length]],
        ]
      );
      if (res.rowCount && res.rowCount > 0) listingsCount++;
    }

    // 3. Last 3 users (index 5,6,7) get flatmate seeker profiles
    const flatmateAbouts = [
      "Final year CS student looking for a quiet flat near campus. I work late on projects but I'm clean and respectful of shared spaces.",
      "2nd year IT girl looking for female flatmates only. Love cooking, prefer veg household. Looking for something affordable and close to Nirma.",
      "Mech student, easy-going and social. Looking for a shared room or private room within budget. Don't mind sharing cooking duties!",
    ];
    const flatmateAreas = [
      ["Gota", "Chandkheda", "Zundal"],
      ["Sola", "SG Road", "Adalaj"],
      ["Tragad", "Vaishnodevi Circle", "Chandkheda"],
    ];

    let flatmatesCount = 0;
    for (let i = 0; i < 3; i++) {
      const userId = users[5 + i];
      const budget = 5000 + i * 2000;
      const res = await db.query(
        `INSERT INTO flatmate_profiles
          (user_id, is_visible, budget_min, budget_max, preferred_areas,
           gender_preference, move_in_date, room_type, has_ac, veg_only, about)
         VALUES ($1, true, $2, $3, $4, $5, now() + interval '${i * 15} days', $6, $7, $8, $9)
         ON CONFLICT (user_id) DO UPDATE SET
           budget_min = EXCLUDED.budget_min,
           budget_max = EXCLUDED.budget_max,
           about = EXCLUDED.about,
           updated_at = now()
         RETURNING id`,
        [
          userId,
          budget,
          budget + 3000,
          flatmateAreas[i],
          i === 1 ? "female" : (i === 2 ? "male" : "any"),
          i === 1 ? "private" : "shared",
          i % 2 === 0,
          i === 1,
          flatmateAbouts[i],
        ]
      );
      if (res.rowCount && res.rowCount > 0) flatmatesCount++;
    }

    return NextResponse.json({
      success: true,
      message: "Seed data created: flat listings + flatmate seekers",
      usersCreated: users.length,
      listingsCreated: listingsCount,
      flatmateProfilesCreated: flatmatesCount,
    });
  } catch (error: any) {
    console.error("Seed error:", error);
    return NextResponse.json({ error: error.message, stack: error.stack }, { status: 500 });
  }
}
