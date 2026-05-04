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

    // Verify actual file magic bytes match the declared MIME type to prevent
    // polyglot uploads where the data URI prefix is spoofed.
    const detectedExtension = detectImageExtension(buffer);
    if (!detectedExtension || detectedExtension !== extension) {
      return NextResponse.json({ error: "File content does not match declared image type" }, { status: 400 });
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
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}

function detectImageExtension(buf: Buffer): string | null {
  // PNG: 89 50 4E 47
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "png";
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  // WebP: RIFF????WEBP
  if (
    buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 &&
    buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50
  ) return "webp";
  return null;
}
