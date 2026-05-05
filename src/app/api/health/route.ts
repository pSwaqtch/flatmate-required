import { db } from "@/lib/db";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const preferredRegion = "bom1";

export async function GET() {
  try {
    const res = await db.query("SELECT 1 as connected");
    return NextResponse.json({ 
      status: "healthy", 
      database: res.rows[0].connected === 1 ? "connected" : "error" 
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    const stack = error instanceof Error ? error.stack : undefined;
    return NextResponse.json({ 
      status: "unhealthy", 
      error: message,
      stack: process.env.NODE_ENV === "development" ? stack : undefined
    }, { status: 500 });
  }
}
