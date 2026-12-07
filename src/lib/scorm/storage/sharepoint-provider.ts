import {
  IScormStorageProvider,
  ScormLaunchUrlParams,
  ScormStorageUploadParams,
  ScormStorageUploadResult,
  StorageProviderType,
} from "./types";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function sanitizeFileName(fileName: string): string {
  return fileName
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Simple in-memory token cache to avoid re-authenticating on every Graph call. */
let cachedToken: { accessToken: string; expiresAt: number } | null = null;

const GRAPH_BASE_URL = "https://graph.microsoft.com/v1.0";

// Maximum file size for simple PUT upload (4 MB).
// Files larger than this use an upload session with chunked transfer.
const SIMPLE_UPLOAD_MAX_BYTES = 4 * 1024 * 1024;

// Upload session chunk size: 3.75 MB (must be a multiple of 320 KiB per Graph API docs).
const UPLOAD_CHUNK_SIZE = 3_932_160; // 3840 * 1024

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

interface SharePointConfig {
  tenantId: string;
  clientId: string;
  clientSecret: string;
  siteId: string;
  driveId: string;
  libraryPath: string;
}

function loadConfig(): SharePointConfig {
  const tenantId = process.env.SHAREPOINT_TENANT_ID?.trim();
  const clientId = process.env.SHAREPOINT_CLIENT_ID?.trim();
  const clientSecret = process.env.SHAREPOINT_CLIENT_SECRET?.trim();
  const siteId = process.env.SHAREPOINT_SITE_ID?.trim();
  const driveId = process.env.SHAREPOINT_DRIVE_ID?.trim();
  const libraryPath = (process.env.SHAREPOINT_LIBRARY_PATH || "/SCORM_Packages").trim();

  const missing: string[] = [];
  if (!tenantId) missing.push("SHAREPOINT_TENANT_ID");
  if (!clientId) missing.push("SHAREPOINT_CLIENT_ID");
  if (!clientSecret) missing.push("SHAREPOINT_CLIENT_SECRET");
  if (!siteId) missing.push("SHAREPOINT_SITE_ID");
  if (!driveId) missing.push("SHAREPOINT_DRIVE_ID");

  if (missing.length > 0) {
    throw new Error(
      `[SharePointStorageProvider] Missing required environment variables: ${missing.join(", ")}. ` +
        `Configure these in .env.local before setting SCORM_STORAGE_PROVIDER=sharepoint.`
    );
  }

  return {
    tenantId: tenantId!,
    clientId: clientId!,
    clientSecret: clientSecret!,
    siteId: siteId!,
    driveId: driveId!,
    libraryPath: libraryPath.startsWith("/") ? libraryPath : `/${libraryPath}`,
  };
}

// ---------------------------------------------------------------------------
// OAuth 2.0 Client Credentials Token Acquisition
// ---------------------------------------------------------------------------

async function getAccessToken(config: SharePointConfig): Promise<string> {
  // Return cached token if still valid (with 60-second safety margin)
  if (cachedToken && Date.now() < cachedToken.expiresAt - 60_000) {
    return cachedToken.accessToken;
  }

  const tokenUrl = `https://login.microsoftonline.com/${config.tenantId}/oauth2/v2.0/token`;
  const body = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: config.clientId,
    client_secret: config.clientSecret,
    scope: "https://graph.microsoft.com/.default",
  });

  console.log("[SharePointStorageProvider] Acquiring access token from Entra ID...");

  const response = await fetch(tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    cachedToken = null;
    throw new Error(
      `[SharePointStorageProvider] Authentication failed (HTTP ${response.status}). ` +
        `Verify SHAREPOINT_TENANT_ID, SHAREPOINT_CLIENT_ID, and SHAREPOINT_CLIENT_SECRET. ` +
        `Response: ${errorBody}`
    );
  }

  const data = await response.json();
  const accessToken = data.access_token;
  const expiresIn = data.expires_in || 3600; // Default 1 hour

  if (!accessToken) {
    throw new Error(
      "[SharePointStorageProvider] Authentication response did not contain an access_token."
    );
  }

  cachedToken = {
    accessToken,
    expiresAt: Date.now() + expiresIn * 1000,
  };

  console.log(
    `[SharePointStorageProvider] Access token acquired. Expires in ${expiresIn}s.`
  );

  return accessToken;
}

// ---------------------------------------------------------------------------
// Graph API Helpers
// ---------------------------------------------------------------------------

async function graphRequest(
  token: string,
  method: string,
  url: string,
  body?: BodyInit | null,
  extraHeaders?: Record<string, string>
): Promise<Response> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    ...extraHeaders,
  };

  const response = await fetch(url, { method, headers, body });
  return response;
}

/**
 * Ensure a folder exists in the drive at the given path.
 * Creates intermediate folders if they don't exist.
 * Uses the "create folder via PATCH" pattern with conflictBehavior.
 */
async function ensureFolder(
  token: string,
  driveId: string,
  folderPath: string
): Promise<void> {
  // Normalize path: remove leading/trailing slashes, split into segments
  const segments = folderPath
    .replace(/^\/+|\/+$/g, "")
    .split("/")
    .filter(Boolean);

  if (segments.length === 0) return;

  // Build each folder level incrementally
  let currentPath = "";
  for (const segment of segments) {
    const parentPath = currentPath || "root";
    const url =
      currentPath === ""
        ? `${GRAPH_BASE_URL}/drives/${driveId}/root/children`
        : `${GRAPH_BASE_URL}/drives/${driveId}/root:/${currentPath}:/children`;

    const response = await graphRequest(token, "POST", url, JSON.stringify({
      name: segment,
      folder: {},
      "@microsoft.graph.conflictBehavior": "replace",
    }), {
      "Content-Type": "application/json",
    });

    if (!response.ok && response.status !== 409) {
      const errorBody = await response.text();
      // 409 Conflict means folder already exists — that's fine
      if (response.status !== 409) {
        throw new Error(
          `[SharePointStorageProvider] Failed to create folder "${segment}" under "${parentPath}" ` +
            `(HTTP ${response.status}): ${errorBody}`
        );
      }
    }

    currentPath = currentPath ? `${currentPath}/${segment}` : segment;
  }

  console.log(`[SharePointStorageProvider] Folder ensured: ${folderPath}`);
}

/**
 * Simple PUT upload for files ≤ 4 MB.
 */
async function simpleUpload(
  token: string,
  driveId: string,
  remotePath: string,
  fileBuffer: ArrayBuffer,
  contentType: string
): Promise<{ id: string; webUrl: string }> {
  const url = `${GRAPH_BASE_URL}/drives/${driveId}/root:/${remotePath}:/content`;

  console.log(
    `[SharePointStorageProvider] Simple upload (${(fileBuffer.byteLength / 1024).toFixed(1)} KB) → ${remotePath}`
  );

  const response = await graphRequest(token, "PUT", url, fileBuffer, {
    "Content-Type": contentType,
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(
      `[SharePointStorageProvider] Upload failed (HTTP ${response.status}) for "${remotePath}": ${errorBody}`
    );
  }

  const data = await response.json();
  return { id: data.id, webUrl: data.webUrl };
}

/**
 * Upload session for files > 4 MB. Uploads in chunks.
 */
async function sessionUpload(
  token: string,
  driveId: string,
  remotePath: string,
  fileBuffer: ArrayBuffer
): Promise<{ id: string; webUrl: string }> {
  // Step 1: Create upload session
  const sessionUrl = `${GRAPH_BASE_URL}/drives/${driveId}/root:/${remotePath}:/createUploadSession`;

  console.log(
    `[SharePointStorageProvider] Creating upload session (${(fileBuffer.byteLength / (1024 * 1024)).toFixed(2)} MB) → ${remotePath}`
  );

  const sessionResponse = await graphRequest(
    token,
    "POST",
    sessionUrl,
    JSON.stringify({
      item: {
        "@microsoft.graph.conflictBehavior": "replace",
      },
    }),
    { "Content-Type": "application/json" }
  );

  if (!sessionResponse.ok) {
    const errorBody = await sessionResponse.text();
    throw new Error(
      `[SharePointStorageProvider] Failed to create upload session (HTTP ${sessionResponse.status}): ${errorBody}`
    );
  }

  const sessionData = await sessionResponse.json();
  const uploadUrl = sessionData.uploadUrl;

  if (!uploadUrl) {
    throw new Error(
      "[SharePointStorageProvider] Upload session response did not contain an uploadUrl."
    );
  }

  // Step 2: Upload in chunks
  const totalSize = fileBuffer.byteLength;
  let offset = 0;
  let lastResponse: Response | null = null;

  while (offset < totalSize) {
    const end = Math.min(offset + UPLOAD_CHUNK_SIZE, totalSize);
    const chunk = fileBuffer.slice(offset, end);

    console.log(
      `[SharePointStorageProvider] Uploading chunk: bytes ${offset}-${end - 1}/${totalSize}`
    );

    // Upload session URL is pre-authenticated — no Bearer token needed
    lastResponse = await fetch(uploadUrl, {
      method: "PUT",
      headers: {
        "Content-Length": String(chunk.byteLength),
        "Content-Range": `bytes ${offset}-${end - 1}/${totalSize}`,
      },
      body: chunk,
    });

    if (!lastResponse.ok && lastResponse.status !== 202) {
      const errorBody = await lastResponse.text();
      throw new Error(
        `[SharePointStorageProvider] Chunk upload failed (HTTP ${lastResponse.status}) ` +
          `at bytes ${offset}-${end - 1}: ${errorBody}`
      );
    }

    offset = end;
  }

  // Final chunk response (status 200 or 201) contains the created item
  if (!lastResponse) {
    throw new Error("[SharePointStorageProvider] Upload session completed with no responses.");
  }

  const data = await lastResponse.json();
  return { id: data.id, webUrl: data.webUrl };
}

// ---------------------------------------------------------------------------
// SharePointStorageProvider
// ---------------------------------------------------------------------------

/**
 * SharePointStorageProvider — Microsoft SharePoint Document Library SCORM Storage.
 *
 * Uploads SCORM ZIP packages to a SharePoint document library via Microsoft Graph REST API.
 *
 * Authentication: OAuth 2.0 client_credentials flow (application-only, no user context).
 * Permissions: Requires Microsoft Graph `Sites.Selected` application permission with
 *   a site-level "write" grant on the target SharePoint site. This is the least-privilege
 *   model — the application can only access explicitly authorized sites.
 *
 * Environment variables required:
 *   SHAREPOINT_TENANT_ID    — Azure AD / Entra ID tenant GUID
 *   SHAREPOINT_CLIENT_ID    — Entra ID application (client) ID
 *   SHAREPOINT_CLIENT_SECRET — Entra ID client secret value
 *   SHAREPOINT_SITE_ID      — Target SharePoint site GUID
 *   SHAREPOINT_DRIVE_ID     — Document library drive GUID
 *   SHAREPOINT_LIBRARY_PATH — Folder path within the library (default: /SCORM_Packages)
 *
 * Graph API endpoints used (all app-context safe, no /me paths):
 *   POST   login.microsoftonline.com/{tenantId}/oauth2/v2.0/token  — Token acquisition
 *   POST   /drives/{driveId}/root/children                         — Create folders
 *   PUT    /drives/{driveId}/root:/{path}:/content                 — Upload file (≤ 4 MB)
 *   POST   /drives/{driveId}/root:/{path}:/createUploadSession     — Upload session (> 4 MB)
 *   DELETE /drives/{driveId}/items/{itemId}                        — Delete file
 *   GET    /drives/{driveId}/root:/{path}                          — Resolve item by path
 */
export class SharePointStorageProvider implements IScormStorageProvider {
  readonly name: StorageProviderType = "sharepoint";

  async uploadPackage(params: ScormStorageUploadParams): Promise<ScormStorageUploadResult> {
    const config = loadConfig();
    const token = await getAccessToken(config);

    const cleanFileName = sanitizeFileName(params.fileName);
    const timestamp = Date.now();
    const courseFolder = `${config.libraryPath}/${params.courseId}`.replace(/^\/+/, "");
    const remotePath = `${courseFolder}/${timestamp}-${cleanFileName}`;

    // Ensure the course folder exists in the document library
    await ensureFolder(token, config.driveId, courseFolder);

    // Read file contents into an ArrayBuffer
    const fileBuffer = await params.file.arrayBuffer();

    // Choose upload method based on file size
    let uploadResult: { id: string; webUrl: string };

    if (fileBuffer.byteLength <= SIMPLE_UPLOAD_MAX_BYTES) {
      uploadResult = await simpleUpload(
        token,
        config.driveId,
        remotePath,
        fileBuffer,
        params.file.type || "application/zip"
      );
    } else {
      uploadResult = await sessionUpload(
        token,
        config.driveId,
        remotePath,
        fileBuffer
      );
    }

    console.log(
      `[SharePointStorageProvider] Upload successful. Item ID: ${uploadResult.id}, ` +
        `Web URL: ${uploadResult.webUrl}`
    );

    // The storagePath stored in the database is the Graph-resolvable path within the drive.
    // The launchUrl uses the same-origin proxy pattern for iframe compatibility.
    const storagePath = `sharepoint/${params.courseId}/${timestamp}-${cleanFileName}`;

    return {
      storagePath,
      launchUrl: `/scorm-content/${storagePath}`,
    };
  }

  getLaunchUrl(params: ScormLaunchUrlParams): string {
    if (params.dbLaunchUrl && params.dbLaunchUrl.trim() !== "") {
      return params.dbLaunchUrl;
    }

    const filePath = params.scormFilePath || "";
    const launchFile = params.launchFile || "index.html";

    if (filePath.startsWith("http://") || filePath.startsWith("https://")) {
      const baseUrl = filePath.endsWith("/") ? filePath : `${filePath}/`;
      return `${baseUrl}${launchFile}`;
    }

    // Serve via same-origin proxy to prevent cross-origin iframe issues
    const cleanPath = filePath.replace(/^\/+/, "");
    return `/scorm-content/${cleanPath}/${launchFile}`;
  }

  async deletePackage(scormFilePath: string): Promise<boolean> {
    const config = loadConfig();
    const token = await getAccessToken(config);

    // Resolve the storage path to a drive path.
    // storagePath format: "sharepoint/{courseId}/{timestamp}-{filename}"
    // Drive path: "{libraryPath}/{courseId}/{timestamp}-{filename}"
    const relativePath = scormFilePath.replace(/^sharepoint\//, "");
    const drivePath = `${config.libraryPath}/${relativePath}`.replace(/^\/+/, "");

    // First, resolve the item by path to get its ID
    const resolveUrl = `${GRAPH_BASE_URL}/drives/${config.driveId}/root:/${drivePath}`;
    const resolveResponse = await graphRequest(token, "GET", resolveUrl);

    if (!resolveResponse.ok) {
      if (resolveResponse.status === 404) {
        console.warn(
          `[SharePointStorageProvider] File not found for deletion: ${drivePath}. May have been already removed.`
        );
        return true; // Already gone — not an error
      }
      const errorBody = await resolveResponse.text();
      throw new Error(
        `[SharePointStorageProvider] Failed to resolve file for deletion (HTTP ${resolveResponse.status}): ${errorBody}`
      );
    }

    const item = await resolveResponse.json();

    // Delete the item
    const deleteUrl = `${GRAPH_BASE_URL}/drives/${config.driveId}/items/${item.id}`;
    const deleteResponse = await graphRequest(token, "DELETE", deleteUrl);

    if (!deleteResponse.ok && deleteResponse.status !== 204) {
      const errorBody = await deleteResponse.text();
      throw new Error(
        `[SharePointStorageProvider] Failed to delete file (HTTP ${deleteResponse.status}): ${errorBody}`
      );
    }

    console.log(`[SharePointStorageProvider] Deleted: ${drivePath}`);
    return true;
  }

  async getFileBuffer(scormFilePath: string): Promise<ArrayBuffer> {
    const config = loadConfig();
    const token = await getAccessToken(config);

    const relativePath = scormFilePath.replace(/^sharepoint\//, "");
    const drivePath = `${config.libraryPath}/${relativePath}`.replace(/^\/+/, "");

    const contentUrl = `${GRAPH_BASE_URL}/drives/${config.driveId}/root:/${drivePath}:/content`;
    const response = await graphRequest(token, "GET", contentUrl);

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(
        `[SharePointStorageProvider] Failed to fetch file content (HTTP ${response.status}) for "${drivePath}": ${errorBody}`
      );
    }

    return await response.arrayBuffer();
  }

  async createUploadSession(params: {
    courseId: string;
    fileName: string;
    fileSize?: number;
    contentType?: string;
  }): Promise<{ uploadUrl: string; storagePath: string; launchUrl: string }> {
    const config = loadConfig();
    const token = await getAccessToken(config);

    const cleanFileName = sanitizeFileName(params.fileName);
    const timestamp = Date.now();
    const courseFolder = `${config.libraryPath}/${params.courseId}`.replace(/^\/+/, "");
    const remotePath = `${courseFolder}/${timestamp}-${cleanFileName}`;

    // Ensure the course folder exists in the document library
    await ensureFolder(token, config.driveId, courseFolder);

    const sessionUrl = `${GRAPH_BASE_URL}/drives/${config.driveId}/root:/${remotePath}:/createUploadSession`;

    console.log(
      `[SharePointStorageProvider] Creating upload session (Direct Upload) → ${remotePath}`
    );

    const sessionResponse = await graphRequest(
      token,
      "POST",
      sessionUrl,
      JSON.stringify({
        item: {
          "@microsoft.graph.conflictBehavior": "replace",
        },
      }),
      { "Content-Type": "application/json" }
    );

    if (!sessionResponse.ok) {
      const errorBody = await sessionResponse.text();
      throw new Error(
        `[SharePointStorageProvider] Failed to create upload session (HTTP ${sessionResponse.status}): ${errorBody}`
      );
    }

    const sessionData = await sessionResponse.json();
    const uploadUrl = sessionData.uploadUrl;

    if (!uploadUrl) {
      throw new Error(
        "[SharePointStorageProvider] Upload session response did not contain an uploadUrl."
      );
    }

    const storagePath = `sharepoint/${params.courseId}/${timestamp}-${cleanFileName}`;

    return {
      uploadUrl,
      storagePath,
      launchUrl: `/scorm-content/${storagePath}`,
    };
  }
}
