import {
  IScormStorageProvider,
  ScormLaunchUrlParams,
  ScormStorageUploadParams,
  ScormStorageUploadResult,
  StorageProviderType,
} from "./types";

function sanitizeFileName(fileName: string): string {
  return fileName
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export class LocalStorageProvider implements IScormStorageProvider {
  readonly name: StorageProviderType = "local";

  async uploadPackage(params: ScormStorageUploadParams): Promise<ScormStorageUploadResult> {
    const cleanFileName = sanitizeFileName(params.fileName);
    const storagePath = `scorm/${params.courseId}/${Date.now()}-${cleanFileName}`;

    // Note: In local disk fallback mode, packages are stored in public/scorm or served as static public assets.
    return {
      storagePath,
      launchUrl: `/${storagePath}`,
    };
  }

  getLaunchUrl(params: ScormLaunchUrlParams): string {
    let dbLaunchUrl = params.dbLaunchUrl;

    // In development, override stored remote Supabase Storage URLs to local paths if needed
    if (
      process.env.NODE_ENV === "development" &&
      dbLaunchUrl &&
      dbLaunchUrl.includes("/storage/v1/object/public/")
    ) {
      dbLaunchUrl = null;
    }

    if (dbLaunchUrl && dbLaunchUrl.trim() !== "") {
      return dbLaunchUrl;
    }

    const filePath = params.scormFilePath || "";
    const launchFile = params.launchFile || "index.html";

    if (filePath.startsWith("http://") || filePath.startsWith("https://")) {
      const baseUrl = filePath.endsWith("/") ? filePath : `${filePath}/`;
      return `${baseUrl}${launchFile}`;
    }

    const cleanPath = filePath.replace(/^\/+/, "");
    if (cleanPath) {
      return `/${cleanPath}/${launchFile}`;
    }

    return `/${launchFile}`;
  }

  async deletePackage(_scormFilePath: string): Promise<boolean> {
    void _scormFilePath;
    return true;
  }

  async getFileBuffer(scormFilePath: string): Promise<ArrayBuffer> {
    const fs = await import("fs/promises");
    const path = await import("path");
    const cleanPath = scormFilePath.replace(/^\/+/, "");

    const fullPath = path.join(process.cwd(), "public", cleanPath);
    const buffer = await fs.readFile(fullPath);
    return buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
  }
}
