import { db } from "@/lib/db";
import { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { SUPPORTED_EMAIL_DOMAINS } from "@/constants";

export async function POST(req: NextRequest) {
  try {
    const seedToken = process.env.SEED_ROUTE_TOKEN;
    const allowSeed = process.env.ALLOW_SEED_ROUTE === "true";
    const providedToken = req.headers.get("x-seed-token");

    if (!allowSeed || !seedToken || providedToken !== seedToken) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    // 0. Clean up existing seed data
    await db.query("TRUNCATE users, listings, bookmarks, flatmate_profiles CASCADE");

    const areas = ["Gota", "Chandkheda", "Adalaj", "Sola", "SG Road", "Vaishnodevi Circle", "Zundal", "Tragad"];
    const landmarks = ["Near Satyamev Royal", "ICB City", "Shantigram", "Campus", "Gota Bridge", "Applewoods"];
    const branches = ["Computer Science", "Information Technology", "Mechanical Engineering", "Civil Engineering", "Chemical Engineering", "Electrical Engineering"];
    const images = [
      "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?q=80&w=2070",
      "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?q=80&w=2070",
      "https://images.unsplash.com/photo-1493809842364-78817add7ffb?q=80&w=2070",
      "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?q=80&w=2070",
      "https://images.unsplash.com/photo-1554995207-c18c203602cb?q=80&w=2070",
      "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?q=80&w=2070",
    ];

    const names = [
      { name: "Arjun Mehta",     gender: "male",   seed: "Arjun" },
      { name: "Priya Shah",      gender: "female",  seed: "Priya" },
      { name: "Dev Patel",       gender: "male",   seed: "Dev" },
      { name: "Neha Joshi",      gender: "female",  seed: "Neha" },
      { name: "Raj Thakkar",     gender: "male",   seed: "Raj" },
      // flatmate seekers
      { name: "Aneka Verma",     gender: "female",  seed: "Aneka" },
      { name: "Felix D'Souza",   gender: "male",   seed: "Felix" },
      { name: "Meera Iyer",      gender: "female",  seed: "Meera" },
      { name: "Yash Trivedi",    gender: "male",   seed: "Yash" },
      { name: "Pooja Rani",      gender: "female",  seed: "Pooja" },
      { name: "Karan Solanki",   gender: "male",   seed: "Karan" },
      { name: "Shreya Desai",    gender: "female",  seed: "Shreya" },
      { name: "Nikhil Bhatt",    gender: "male",   seed: "Nikhil" },
      { name: "Riya Agarwal",    gender: "female",  seed: "Riya" },
      { name: "Sarthak Modi",    gender: "male",   seed: "Sarthak" },
    ];

    // 1. Create 15 seed users
    const users: string[] = [];
    for (let i = 0; i < names.length; i++) {
      const { name, gender, seed } = names[i];
      const avatar = `https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`;
      const res = await db.query(
        `INSERT INTO users (full_name, email, phone, phone_verified, gender, year_of_study, branch, avatar_url, firebase_uid)
         VALUES ($1, $2, $3, true, $4, $5, $6, $7, $8)
         ON CONFLICT (email) DO UPDATE SET full_name = EXCLUDED.full_name, avatar_url = EXCLUDED.avatar_url
         RETURNING id`,
        [
          name,
          `seed${i + 1}@${SUPPORTED_EMAIL_DOMAINS[i % SUPPORTED_EMAIL_DOMAINS.length]}`,
          `+919000000${String(i).padStart(3, "0")}`,
          gender,
          (i % 4) + 1,
          branches[i % branches.length],
          avatar,
          `seed_user_${i + 1}`,
        ]
      );
      users.push(res.rows[0].id);
    }

    // 2. First 5 users get flat listings (15 total, 3 per user)
    const AMENITY_POOL = ["wifi", "ac", "fridge", "tv", "washing", "kitchen", "power_backup", "parking", "cook", "geyser", "gym", "cctv"];
    const SIZE_POOL = ["1rk", "1bhk", "2bhk", "3bhk", "4bhk"];
    const HIGHLIGHT_POOL = [
      "Attached washroom", "Attached balcony", "Gated society", "Newly built",
      "Separate washrooms", "Market nearby", "Public transport nearby", "Park nearby",
      "No restriction on timing", "House keeping", "Girls only building", "Close to campus",
    ];

    const pickRandom = <T>(arr: T[], n: number): T[] =>
      [...arr].sort(() => Math.random() - 0.5).slice(0, n);

    let listingsCount = 0;
    for (let i = 0; i < 15; i++) {
      const userId = users[i % 5];
      const area = areas[i % areas.length];
      const landmark = landmarks[i % landmarks.length];
      const rent = 5000 + Math.round(Math.random() * 8000);
      const size = SIZE_POOL[i % SIZE_POOL.length];
      const genderPref = ["any", "male", "female", "any"][i % 4];
      const amenities = pickRandom(AMENITY_POOL, 3 + (i % 4));
      const highlights = pickRandom(HIGHLIGHT_POOL, 2 + (i % 4));
      const res = await db.query(
        `INSERT INTO listings (
          user_id, type, title, description, location_area, location_landmark, location_link,
          gender_preference, total_rent, rent_share_per_person, size, room_type,
          furnishing, move_in_date, photos, share_phone,
          amenities, highlights
        )
        VALUES ($1,'has_flat',$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,now() + interval '${i * 3} days',$12,$13,$14,$15)
        ON CONFLICT DO NOTHING
        RETURNING id`,
        [
          userId,
          `${size.toUpperCase()} ${i % 2 === 0 ? "Cozy" : "Spacious"} room in ${area} – ${landmark}`,
          `Fully verified student posting this flat. Great connectivity to campus. Listing #${i + 1}.`,
          area,
          landmark,
          `https://www.google.com/maps?q=${23.1 + i * 0.01},${72.5 + i * 0.01}`,
          genderPref,
          rent * 2,
          rent,
          size,
          i % 2 === 0 ? "private" : "shared",
          i % 2 === 0 ? "furnished" : "semi_furnished",
          [images[i % images.length], images[(i + 1) % images.length]],
          Math.random() > 0.4,
          amenities,
          highlights,
        ]
      );
      if (res.rowCount && res.rowCount > 0) listingsCount++;
    }

    // 3. Users index 5–14 (10 flatmate seekers)
    const flatmateData = [
      {
        about: "Final year CS student looking for a quiet flat near campus. I work late on projects but I'm clean and respectful of shared spaces.",
        areas: ["Gota", "Chandkheda", "Zundal"],
        budget: [5000, 8000],
        gender_pref: "any",
        room_type: "shared",
        days: 0,
      },
      {
        about: "2nd year IT girl, love cooking, prefer a veg household. Looking for female flatmates only. Something affordable near campus.",
        areas: ["Sola", "SG Road", "Adalaj"],
        budget: [4000, 7000],
        gender_pref: "female",
        room_type: "private",
        days: 15,
      },
      {
        about: "Mech student, easy-going and social. Looking for a shared room within budget. Don't mind sharing cooking duties!",
        areas: ["Tragad", "Vaishnodevi Circle", "Chandkheda"],
        budget: [6000, 9000],
        gender_pref: "male",
        room_type: "shared",
        days: 7,
      },
      {
        about: "Civil Engg 3rd year. Quiet, studious. Prefer a private room with AC. Non-veg household okay. Available immediately.",
        areas: ["Gota", "Adalaj"],
        budget: [7000, 11000],
        gender_pref: "male",
        room_type: "private",
        days: 0,
      },
      {
        about: "Chemical Engg student. Early riser, keep things tidy. Looking for girls-only flat, veg preferred. Commute to campus daily.",
        areas: ["SG Road", "Gota", "Chandkheda"],
        budget: [4500, 7500],
        gender_pref: "female",
        room_type: "shared",
        days: 20,
      },
      {
        about: "IT 1st year student. New to Ahmedabad, looking for a safe and friendly place close to university. Flexible on room type.",
        areas: ["Zundal", "Tragad", "Vaishnodevi Circle"],
        budget: [5000, 8000],
        gender_pref: "any",
        room_type: "shared",
        days: 30,
      },
      {
        about: "CS 4th year. Working on startup side-projects so need stable WiFi and a quiet environment. Can cook, keeps space clean.",
        areas: ["Chandkheda", "Sola", "Adalaj"],
        budget: [6000, 10000],
        gender_pref: "male",
        room_type: "private",
        days: 5,
      },
      {
        about: "MBA aspirant finishing engineering. Looking for motivated flatmates. Prefer co-ed or girls flat. AC is a must in summer.",
        areas: ["SG Road", "Gota"],
        budget: [8000, 12000],
        gender_pref: "female",
        room_type: "private",
        days: 10,
      },
      {
        about: "Electrical Engg 2nd year. Budget-conscious, looking for shared room. Flexible on area as long as bus connectivity is good.",
        areas: ["Adalaj", "Chandkheda", "Tragad", "Gota"],
        budget: [3500, 6000],
        gender_pref: "male",
        room_type: "shared",
        days: 45,
      },
      {
        about: "Final sem student, leaving in 6 months. Looking for short-notice, month-to-month arrangement. Clean, responsible.",
        areas: ["Gota", "Zundal", "Vaishnodevi Circle"],
        budget: [5500, 9000],
        gender_pref: "any",
        room_type: "shared",
        days: 0,
      },
    ];

    let flatmatesCount = 0;
    for (let i = 0; i < flatmateData.length; i++) {
      const d = flatmateData[i];
      const userId = users[5 + i];
      const amenities = pickRandom(AMENITY_POOL, 2 + (i % 4));
      const highlights = pickRandom(HIGHLIGHT_POOL, 1 + (i % 4));
      const res = await db.query(
        `INSERT INTO flatmate_profiles
          (user_id, is_visible, budget_min, budget_max, preferred_areas,
           gender_preference, move_in_date, room_type, about, share_phone,
           amenities, highlights)
         VALUES ($1, true, $2, $3, $4, $5, now() + interval '${d.days} days', $6, $7, $8, $9, $10)
         ON CONFLICT (user_id) DO UPDATE SET
           budget_min = EXCLUDED.budget_min, budget_max = EXCLUDED.budget_max,
           preferred_areas = EXCLUDED.preferred_areas, about = EXCLUDED.about,
           share_phone = EXCLUDED.share_phone,
           amenities = EXCLUDED.amenities, highlights = EXCLUDED.highlights,
           updated_at = now()
         RETURNING id`,
        [userId, d.budget[0], d.budget[1], d.areas, d.gender_pref, d.room_type, d.about, Math.random() > 0.4, amenities, highlights]
      );
      if (res.rowCount && res.rowCount > 0) flatmatesCount++;
    }

    return NextResponse.json({
      success: true,
      usersCreated: users.length,
      listingsCreated: listingsCount,
      flatmateProfilesCreated: flatmatesCount,
    });
  } catch (error: unknown) {
    console.error("Seed error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
