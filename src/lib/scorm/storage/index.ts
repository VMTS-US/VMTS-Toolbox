import { CourseVersion } from "@/lib/lms-types";
import { LocalStorageProvider } from "./local-provider";
import { S3StorageProvider } from "./s3-provider";
import { SharePointStorageProvider } from "./sharepoint-provider";
import { IScormStorageProvider, StorageProviderType } from "./types";

export * from "./types";
export { LocalStorageProvider } from "./local-provider";
export { S3StorageProvider } from "./s3-provider";
export { SharePointStorageProvider } from "./sharepoint-provider";

let currentProviderInstance: IScormStorageProvider | null = null;

export function resolveStorageProviderType(): StorageProviderType {
  const envProvider = (process.env.SCORM_STORAGE_PROVIDER || "").toLowerCase().trim();

  if (envProvider === "sharepoint") {
    return "sharepoint";
  }

  if (envProvider === "s3" || process.env.SCORM_STORAGE_ENDPOINT) {
    return "s3";
  }

  return "local";
}

export function getStorageProvider(overrideType?: StorageProviderType): IScormStorageProvider {
  const providerType = overrideType || resolveStorageProviderType();

  if (!overrideType && currentProviderInstance && currentProviderInstance.name === providerType) {
    return currentProviderInstance;
  }

  let provider: IScormStorageProvider;

  switch (providerType) {
    case "sharepoint":
      provider = new SharePointStorageProvider();
      break;
    case "s3":
      provider = new S3StorageProvider();
      break;
    case "local":
    default:
      provider = new LocalStorageProvider();
      break;
  }

  if (!overrideType) {
    currentProviderInstance = provider;
  }

  return provider;
}

/**
 * Resolves the launch URL for a given CourseVersion using the active storage provider.
 *
 * For direct video/PDF media files, `scorm_file_path` IS the file itself — e.g.
 * `sharepoint/{courseId}/{ts}-training.mp4`. In that case we must NOT append
 * `launch_file` again (which would produce `.../training.mp4/training.mp4`).
 * Instead we route directly through the `/scorm-content` proxy which handles
 * authentication enforcement and HTTP range request support for streaming.
 *
 * SCORM ZIP packages keep the original behaviour: the provider appends the inner
 * `launch_file` (e.g. `index.html`) to the package path.
 */
export function getScormLaunchUrl(version: CourseVersion): string {
  const provider = getStorageProvider();
  const scormFilePath = version.scorm_file_path || version.r2_file_path || "";

  // If a pre-computed launch URL is already stored in the database use it via
  // the provider (which may apply dev-mode overrides for local development).
  if (version.launch_url && version.launch_url.trim() !== "") {
    return provider.getLaunchUrl({
      scormFilePath,
      launchFile: version.launch_file || "index.html",
      dbLaunchUrl: version.launch_url,
    });
  }

  // Detect direct media / document files: the stored path ends with a media
  // extension, meaning the file itself (not a ZIP) was uploaded.
  const isDirectMediaFile = /\.(mp4|webm|mov|m4v|mkv|avi|mp3|wav|ogg|pdf)$/i.test(scormFilePath);
  if (isDirectMediaFile && scormFilePath) {
    // Strip any accidental leading slash so the proxy path is always clean.
    const cleanPath = scormFilePath.replace(/^\/+/, "");
    return `/scorm-content/${cleanPath}`;
  }

  // Default: SCORM ZIP package — delegate fully to the active provider.
  return provider.getLaunchUrl({
    scormFilePath,
    launchFile: version.launch_file || "index.html",
    dbLaunchUrl: version.launch_url,
  });
}
