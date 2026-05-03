import { db } from "@/lib/db";
import { NextResponse } from "next/server";

export async function POST() {
  try {
    if (process.env.NODE_ENV === "production") {
      return NextResponse.json({ error: "Not allowed in production" }, { status: 403 });
    }

    const areas = ["Gota", "Chandkheda", "Adalaj", "Sola", "SG Road", "Vaishnodevi Circle", "Zundal", "Tragad"];
    const landmarks = ["Near Satyamev Royal", "ICB City", "Shantigram", "Nirma University", "Gota Bridge", "Applewoods"];
    const branches = ["Computer Science", "Information Technology", "Mechanical Engineering", "Civil Engineering", "Chemical Engineering", "Electrical Engineering"];
    const images = [
      "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?q=80&w=2070",
      "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?q=80&w=2070",
      "https://images.unsplash.com/photo-1493809842364-78817add7ffb?q=80&w=2070",
      "https://images.unsplash.com/photo-1536376074432-bf1340112449?q=80&w=2070",
      "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?q=80&w=2070",
      "https://images.unsplash.com/photo-1554995207-c18c203602cb?q=80&w=2070"
    ];

    // 1. Create 5 diverse users
    const users = [];
    for (let i = 1; i <= 5; i++) {
      const gender = i % 2 === 0 ? 'female' : 'male';
      const name = gender === 'male' ? `Student ${i} Kumar` : `Student ${i} Kumari`;
      const res = await db.query(`
        INSERT INTO users (full_name, email, phone, phone_verified, gender, year_of_study, branch, firebase_uid)
        VALUES ($1, $2, $3, true, $4, $5, $6, $7)
        ON CONFLICT (email) DO UPDATE SET full_name = EXCLUDED.full_name
        RETURNING id
      `, [name, `student${i}@nirmauni.ac.in`, `+91900000000${i}`, gender, (i % 4) + 1, branches[i % branches.length], `seed_user_${i}`]);
      users.push(res.rows[0].id);
    }

    // 2. Create 20 diverse listings
    let listingsCount = 0;
    for (let i = 0; i < 20; i++) {
      const userId = users[i % users.length];
      const type = i % 3 === 0 ? 'looking_for_flat' : 'has_flat';
      const area = areas[i % areas.length];
      const landmark = landmarks[i % landmarks.length];
      const rent = 5000 + (Math.random() * 10000);
      const isVeg = i % 2 === 0;
      const hasAc = i % 3 === 0;
      const genderPref = i % 4 === 0 ? 'any' : (i % 2 === 0 ? 'female' : 'male');
      
      const res = await db.query(`
        INSERT INTO listings (
          user_id, type, title, description, location_area, location_landmark, 
          gender_preference, total_rent, rent_share_per_person, room_type, 
          has_ac, furnishing, veg_only, move_in_date, photos
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, now() + interval '${i} days', $14)
        RETURNING id
      `, [
        userId, 
        type, 
        `${type === 'has_flat' ? 'Room in' : 'Need flat in'} ${area} - ${landmark}`,
        `This is a sample listing for testing purposes. Fully verified Nirma student. Listing #${i+1}`,
        area,
        landmark,
        genderPref,
        type === 'has_flat' ? rent * 2 : null,
        rent,
        i % 2 === 0 ? 'private' : 'shared',
        hasAc,
        i % 2 === 0 ? 'furnished' : 'semi_furnished',
        isVeg,
        [images[i % images.length], images[(i + 1) % images.length]]
      ]);
      if (res.rowCount && res.rowCount > 0) listingsCount++;
    }

    return NextResponse.json({ 
      success: true, 
      message: "Heavy sample data seeded successfully",
      usersCreated: users.length,
      listingsCreated: listingsCount
    });
  } catch (error: any) {
    console.error("Seed error:", error);
    return NextResponse.json({ error: error.message, stack: error.stack }, { status: 500 });
  }
}
