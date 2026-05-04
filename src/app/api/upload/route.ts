import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { getAuthUser } from "@/lib/auth-helper";

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.json();
    const { image } = formData; // Base64 image from client

    if (typeof image !== "string" || !image.startsWith("data:image/")) {
      return NextResponse.json({ error: "No image provided" }, { status: 400 });
    }

    const mimeMatch = image.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,/);
    const mimeType = mimeMatch?.[1] || "";
    const allowedTypes: Record<string, string> = {
      "image/png": "png",
      "image/jpeg": "jpg",
      "image/jpg": "jpg",
      "image/webp": "webp",
    };
    const extension = allowedTypes[mimeType];
    if (!extension) {
      return NextResponse.json({ error: "Unsupported image type" }, { status: 400 });
    }

    // Extract base64 data
    const base64Data = image.split(",")[1];
    if (!base64Data) {
      return NextResponse.json({ error: "Invalid image data" }, { status: 400 });
    }

    const estimatedSize = Buffer.byteLength(base64Data, "base64");
    if (estimatedSize > 5 * 1024 * 1024) {
      return NextResponse.json({ error: "Image too large" }, { status: 413 });
    }

    const buffer = Buffer.from(base64Data, "base64");
    if (buffer.length === 0) {
      return NextResponse.json({ error: "Invalid image data" }, { status: 400 });
    }

    // Define path
    const uploadDir = join(process.cwd(), "public", "uploads");
    const fileName = `${crypto.randomUUID()}.${extension}`;
    const filePath = join(uploadDir, fileName);

    // Ensure directory exists
    try {
      await mkdir(uploadDir, { recursive: true });
    } catch {}

    // Write file
    await writeFile(filePath, buffer);

    return NextResponse.json({ 
      url: `/uploads/${fileName}`,
      success: true 
    });
  } catch (error: unknown) {
    console.error("Upload error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: "Upload failed: " + message }, { status: 500 });
  }
}
