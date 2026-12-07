import { NextResponse } from "next/server";
import JSZip from "jszip";
import { getStorageProvider } from "@/lib/scorm/storage";
import { createClient } from "@/utils/supabase/server";

interface CachedZip {
  zip: JSZip;
  timestamp: number;
}

const zipCache = new Map<string, CachedZip>();
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes
const MAX_CACHE_ENTRIES = 5; // Cap in-memory cached zips to prevent memory pressure

function setZipCache(key: string, zip: JSZip) {
  // If cache is at max capacity, evict the oldest entry
  if (zipCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = zipCache.keys().next().value;
    if (oldestKey) {
      zipCache.delete(oldestKey);
      console.log(`[scorm-content] Evicted oldest SCORM zip from memory cache: ${oldestKey}`);
    }
  }
  zipCache.set(key, { zip, timestamp: Date.now() });
}

function getMimeType(filePath: string): string {
  const ext = filePath.split(".").pop()?.toLowerCase() || "";
  switch (ext) {
    case "html":
    case "htm":
      return "text/html; charset=utf-8";
    case "js":
    case "mjs":
      return "application/javascript; charset=utf-8";
    case "css":
      return "text/css; charset=utf-8";
    case "png":
      return "image/png";
    case "jpg":
    case "jpeg":
      return "image/jpeg";
    case "gif":
      return "image/gif";
    case "svg":
      return "image/svg+xml";
    case "json":
      return "application/json; charset=utf-8";
    case "xml":
      return "application/xml; charset=utf-8";
    case "mp3":
      return "audio/mpeg";
    case "mp4":
      return "video/mp4";
    case "wav":
      return "audio/wav";
    case "ogg":
      return "audio/ogg";
    case "webm":
      return "video/webm";
    case "woff":
      return "font/woff";
    case "woff2":
      return "font/woff2";
    case "ttf":
      return "font/ttf";
    case "otf":
      return "font/otf";
    case "eot":
      return "application/vnd.ms-fontobject";
    case "pdf":
      return "application/pdf";
    case "txt":
      return "text/plain; charset=utf-8";
    default:
      return "application/octet-stream";
  }
}

function findZipEntry(zip: JSZip, targetPath: string): JSZip.JSZipObject | null {
  // 1. Direct match
  let entry = zip.file(targetPath);
  if (entry) return entry;

  const decoded = decodeURIComponent(targetPath);
  entry = zip.file(decoded);
  if (entry) return entry;

  // 2. Normalized path (remove leading / or ./)
  const normalized = decoded.replace(/^\.?\//, "").replace(/\\/g, "/");
  entry = zip.file(normalized);
  if (entry) return entry;

  // 3. Case-insensitive match or path without leading folder
  const normalizedLower = normalized.toLowerCase();
  const allFiles = Object.keys(zip.files);

  for (const fileName of allFiles) {
    const cleanFileName = fileName.replace(/^\.?\//, "").replace(/\\/g, "/");
    if (cleanFileName.toLowerCase() === normalizedLower) {
      return zip.files[fileName];
    }
  }

  // 4. Match suffix if SCORM zip contains a root wrapper folder
  for (const fileName of allFiles) {
    const cleanFileName = fileName.replace(/^\.?\//, "").replace(/\\/g, "/");
    if (cleanFileName.toLowerCase().endsWith("/" + normalizedLower)) {
      return zip.files[fileName];
    }
  }

  return null;
}

export async function GET(
  request: Request,
  props: { params: Promise<{ path?: string[] }> }
) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const params = await props.params;
    const pathSegments = params.path || [];

    if (pathSegments.length === 0) {
      return new NextResponse("SCORM/Video Content Path Required", { status: 400 });
    }

    const fullPath = pathSegments.join("/");
    const isDirectFile = /\.(mp4|webm|mov|m4v|mkv|avi|mp3|wav|ogg|pdf)$/i.test(fullPath);

    const provider = getStorageProvider();
    if (!provider.getFileBuffer) {
      return new NextResponse("Storage provider does not support file retrieval.", {
        status: 500,
      });
    }

    // Direct media/document file request (e.g., MP4 video or PDF document stored in SharePoint / Local / S3)
    if (isDirectFile) {
      console.log(`[scorm-content] Fetching direct file: ${fullPath}`);
      const arrayBuffer = await provider.getFileBuffer(fullPath);
      const buffer = Buffer.from(arrayBuffer);
      const mimeType = getMimeType(fullPath);
      const totalLength = buffer.length;

      const rangeHeader = request.headers.get("range");

      if (rangeHeader) {
        const parts = rangeHeader.replace(/bytes=/, "").split("-");
        const start = parseInt(parts[0], 10) || 0;
        const end = parts[1] ? parseInt(parts[1], 10) : totalLength - 1;

        if (start >= totalLength || end >= totalLength) {
          return new NextResponse(null, {
            status: 416,
            headers: {
              "Content-Range": `bytes */${totalLength}`,
            },
          });
        }

        const chunk = buffer.subarray(start, end + 1);

        return new NextResponse(chunk as unknown as BodyInit, {
          status: 206,
          headers: {
            "Content-Range": `bytes ${start}-${end}/${totalLength}`,
            "Accept-Ranges": "bytes",
            "Content-Length": chunk.length.toString(),
            "Content-Type": mimeType,
            "Cache-Control": "public, max-age=3600",
            "X-Frame-Options": "SAMEORIGIN",
            "Content-Disposition": mimeType === "application/pdf" ? "inline" : "inline",
          },
        });
      }

      return new NextResponse(buffer as unknown as BodyInit, {
        status: 200,
        headers: {
          "Accept-Ranges": "bytes",
          "Content-Length": totalLength.toString(),
          "Content-Type": mimeType,
          "Cache-Control": "public, max-age=3600",
          "X-Frame-Options": "SAMEORIGIN",
          "Content-Disposition": mimeType === "application/pdf" ? "inline" : "inline",
        },
      });
    }

    // SCORM ZIP package request
    const zipIndex = pathSegments.findIndex((seg) => seg.toLowerCase().endsWith(".zip"));

    let scormFilePath: string;
    let innerFilePath: string;

    if (zipIndex !== -1) {
      scormFilePath = pathSegments.slice(0, zipIndex + 1).join("/");
      innerFilePath = pathSegments.slice(zipIndex + 1).join("/");
    } else {
      scormFilePath = pathSegments.slice(0, -1).join("/");
      innerFilePath = pathSegments[pathSegments.length - 1];
    }

    if (!innerFilePath) {
      innerFilePath = "index.html";
    }

    let zipInstance: JSZip;
    const cached = zipCache.get(scormFilePath);

    if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
      zipInstance = cached.zip;
    } else {
      console.log(`[scorm-content] Fetching SCORM package buffer for: ${scormFilePath}`);
      const buffer = await provider.getFileBuffer(scormFilePath);
      zipInstance = await JSZip.loadAsync(buffer);
      setZipCache(scormFilePath, zipInstance);
    }

    const zipEntry = findZipEntry(zipInstance, innerFilePath);

    if (!zipEntry || zipEntry.dir) {
      console.warn(`[scorm-content] File not found in zip "${scormFilePath}": ${innerFilePath}`);
      return new NextResponse(`File "${innerFilePath}" not found in SCORM package.`, {
        status: 404,
      });
    }

    const fileContent = await zipEntry.async("nodebuffer");
    const mimeType = getMimeType(innerFilePath);

    return new NextResponse(fileContent as unknown as BodyInit, {
      headers: {
        "Content-Type": mimeType,
        "Cache-Control": "public, max-age=3600",
        "X-Frame-Options": "SAMEORIGIN",
      },
    });
  } catch (error) {
    console.error("[scorm-content] Error serving content:", error);
    return new NextResponse(
      error instanceof Error ? error.message : "Error serving content.",
      { status: 500 }
    );
  }
}
