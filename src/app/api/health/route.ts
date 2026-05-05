import { db } from "@/lib/db";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const res = await db.query("SELECT 1 as connected");
    return NextResponse.json({ 
      status: "healthy", 
      database: res.rows[0].connected === 1 ? "connected" : "error" 
    });
  } catch (error: any) {
    return NextResponse.json({ 
      status: "unhealthy", 
      error: error.message,
      stack: process.env.NODE_ENV === "development" ? error.stack : undefined
    }, { status: 500 });
  }
}
