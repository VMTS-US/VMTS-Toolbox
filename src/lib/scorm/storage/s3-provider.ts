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

export class S3StorageProvider implements IScormStorageProvider {
  readonly name: StorageProviderType = "s3";

  async uploadPackage(params: ScormStorageUploadParams): Promise<ScormStorageUploadResult> {
    const cleanFileName = sanitizeFileName(params.fileName);
    const storagePath = `scorm/${params.courseId}/${Date.now()}-${cleanFileName}`;

    const publicStorageUrl =
      process.env.NEXT_PUBLIC_SCORM_STORAGE_PUBLIC_URL || process.env.NEXT_PUBLIC_R2_PUBLIC_URL;

    const launchUrl = publicStorageUrl
      ? `/scorm-content/${storagePath}`
      : `/${storagePath}`;

    return {
      storagePath,
      launchUrl,
    };
  }

  getLaunchUrl(params: ScormLaunchUrlParams): string {
    let dbLaunchUrl = params.dbLaunchUrl;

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

    const publicStorageUrl =
      process.env.NEXT_PUBLIC_SCORM_STORAGE_PUBLIC_URL || process.env.NEXT_PUBLIC_R2_PUBLIC_URL;

    if (publicStorageUrl && filePath) {
      const cleanPath = filePath.startsWith("/") ? filePath.slice(1) : filePath;
      return `/scorm-content/${cleanPath}/${launchFile}`;
    }

    const cleanPath = filePath.replace(/^\/+/, "");
    return `/${cleanPath}/${launchFile}`;
  }

  async deletePackage(_scormFilePath: string): Promise<boolean> {
    void _scormFilePath;
    return true;
  }

  async getFileBuffer(scormFilePath: string): Promise<ArrayBuffer> {
    const cleanPath = scormFilePath.replace(/^\/+/, "");
    const publicStorageUrl =
      process.env.NEXT_PUBLIC_SCORM_STORAGE_PUBLIC_URL || process.env.NEXT_PUBLIC_R2_PUBLIC_URL;
    if (publicStorageUrl) {
      const url = `${publicStorageUrl.replace(/\/+$/, "")}/${cleanPath}`;
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`[S3StorageProvider] Failed to fetch file from ${url} (HTTP ${res.status})`);
      }
      return await res.arrayBuffer();
    }
    throw new Error("[S3StorageProvider] Public storage URL is not configured.");
  }
}
