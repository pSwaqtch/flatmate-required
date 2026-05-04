const http = require("http");
const crypto = require("crypto");
const path = require("path");
const { mkdir, writeFile, readFile, stat } = require("fs/promises");

const PORT = Number(process.env.MEDIA_PORT || 4100);
const HOST = process.env.MEDIA_HOST || "127.0.0.1";
const STORAGE_DIR = path.resolve(process.env.MEDIA_STORAGE_DIR || "/var/www/uploads");
const UPLOAD_TOKEN = process.env.MEDIA_UPLOAD_TOKEN || "";
const MAX_BYTES = 5 * 1024 * 1024;

if (!UPLOAD_TOKEN) {
  console.error("FATAL: MEDIA_UPLOAD_TOKEN is not set. Refusing to start.");
  process.exit(1);
}
const ROBOTS_HEADER = "noindex, nofollow, noarchive, nosnippet, noimageindex";

function json(res, statusCode, payload, extraHeaders = {}) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "X-Robots-Tag": ROBOTS_HEADER,
    "Cache-Control": "no-store",
    ...extraHeaders,
  });
  res.end(JSON.stringify(payload));
}

function text(res, statusCode, body, contentType = "text/plain; charset=utf-8", extraHeaders = {}) {
  res.writeHead(statusCode, {
    "Content-Type": contentType,
    "X-Robots-Tag": ROBOTS_HEADER,
    "Cache-Control": "no-store",
    ...extraHeaders,
  });
  res.end(body);
}

function detectImageExtension(buf) {
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "png";
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  if (
    buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 &&
    buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50
  ) return "webp";
  return null;
}

function contentTypeFor(ext) {
  if (ext === "png") return "image/png";
  if (ext === "jpg") return "image/jpeg";
  if (ext === "webp") return "image/webp";
  return "application/octet-stream";
}

function authOk(req) {
  if (!UPLOAD_TOKEN) return false;
  return req.headers["x-upload-token"] === UPLOAD_TOKEN;
}

async function readJsonBody(req, limitBytes = MAX_BYTES + 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > limitBytes) {
        reject(Object.assign(new Error("Payload too large"), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        const raw = Buffer.concat(chunks).toString("utf8");
        resolve(raw ? JSON.parse(raw) : {});
      } catch (error) {
        reject(Object.assign(error, { statusCode: 400 }));
      }
    });
    req.on("error", reject);
  });
}

async function ensureStorageDir() {
  await mkdir(STORAGE_DIR, { recursive: true });
}

async function handleUpload(req, res) {
  if (req.method !== "POST") {
    return text(res, 405, "Method Not Allowed");
  }
  if (!authOk(req)) {
    return json(res, 401, { error: "Unauthorized" });
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch (error) {
    return json(res, error.statusCode || 400, { error: error.message || "Invalid payload" });
  }

  const image = body.image;
  if (typeof image !== "string" || !image.startsWith("data:image/")) {
    return json(res, 400, { error: "No image provided" });
  }

  const mimeMatch = image.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,/);
  const mimeType = mimeMatch?.[1] || "";
  const allowedTypes = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/jpg": "jpg",
    "image/webp": "webp",
  };
  const extension = allowedTypes[mimeType];
  if (!extension) {
    return json(res, 400, { error: "Unsupported image type" });
  }

  const base64Data = image.split(",")[1];
  if (!base64Data) {
    return json(res, 400, { error: "Invalid image data" });
  }

  const estimatedSize = Buffer.byteLength(base64Data, "base64");
  if (estimatedSize > MAX_BYTES) {
    return json(res, 413, { error: "Image too large" });
  }

  const buffer = Buffer.from(base64Data, "base64");
  if (buffer.length === 0) {
    return json(res, 400, { error: "Invalid image data" });
  }

  const detectedExtension = detectImageExtension(buffer);
  if (!detectedExtension || detectedExtension !== extension) {
    return json(res, 400, { error: "File content does not match declared image type" });
  }

  await ensureStorageDir();
  const fileName = `${crypto.randomUUID()}.${extension}`;
  const filePath = path.join(STORAGE_DIR, fileName);
  await writeFile(filePath, buffer);

  return json(res, 200, {
    success: true,
    url: `/uploads/${fileName}`,
    fileName,
    size: buffer.length,
  });
}

async function serveUpload(req, res, pathname) {
  const safeName = path.basename(pathname);
  if (!safeName || safeName === "." || safeName === "/") {
    return text(res, 404, "Not Found");
  }

  const filePath = path.join(STORAGE_DIR, safeName);
  try {
    const fileStat = await stat(filePath);
    if (!fileStat.isFile()) {
      return text(res, 404, "Not Found");
    }
    const ext = path.extname(safeName).slice(1).toLowerCase();
    const data = await readFile(filePath);
    res.writeHead(200, {
      "Content-Type": contentTypeFor(ext),
      "Content-Length": data.length,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Robots-Tag": ROBOTS_HEADER,
      "X-Content-Type-Options": "nosniff",
    });
    res.end(data);
  } catch {
    text(res, 404, "Not Found");
  }
}

async function handler(req, res) {
  const url = new URL(req.url, "http://localhost");
  const { pathname } = url;

  if (pathname === "/health") {
    return json(res, 200, { ok: true });
  }

  if (pathname === "/api/upload") {
    return handleUpload(req, res);
  }

  if (pathname.startsWith("/uploads/")) {
    return serveUpload(req, res, pathname.slice("/uploads/".length));
  }

  if (pathname === "/") {
    return text(res, 200, "FlatMate media server");
  }

  return text(res, 404, "Not Found");
}

const server = http.createServer((req, res) => {
  handler(req, res).catch((error) => {
    console.error("Media server error:", error);
    text(res, 500, "Internal Server Error");
  });
});

server.listen(PORT, HOST, () => {
  console.log(`FlatMate media server listening on http://${HOST}:${PORT}`);
  console.log(`Uploads directory: ${STORAGE_DIR}`);
});
