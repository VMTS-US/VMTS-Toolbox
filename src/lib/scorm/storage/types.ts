/**
 * SCORM Storage Provider Interface & Types
 *
 * Abstract storage providers (Local Disk, S3/R2 Object Storage, SharePoint Document Library)
 * to decouple training asset file storage from business logic, database tables, and player components.
 */

export type StorageProviderType = "local" | "s3" | "sharepoint";

export interface ScormStorageUploadParams {
  courseId: string;
  file: File;
  fileName: string;
}

export interface ScormStorageUploadResult {
  storagePath: string;
  launchUrl?: string;
}

export interface ScormLaunchUrlParams {
  scormFilePath: string;
  launchFile?: string | null;
  dbLaunchUrl?: string | null;
}

export interface IScormStorageProvider {
  /** Provider identifier: 'local' | 's3' | 'sharepoint' */
  readonly name: StorageProviderType;

  /** Upload and persist a SCORM package ZIP or extracted assets */
  uploadPackage(params: ScormStorageUploadParams): Promise<ScormStorageUploadResult>;

  /** Resolve the public or proxy launch URL for a SCORM package version */
  getLaunchUrl(params: ScormLaunchUrlParams): string;

  /** Optional: Download raw file buffer of a SCORM package */
  getFileBuffer?(scormFilePath: string): Promise<ArrayBuffer>;

  /** Optional: Delete a stored SCORM package version */
  deletePackage?(scormFilePath: string): Promise<boolean>;

  /** Optional: Create a direct-to-storage upload session URL */
  createUploadSession?(params: {
    courseId: string;
    fileName: string;
    fileSize?: number;
    contentType?: string;
  }): Promise<{ uploadUrl: string; storagePath: string; launchUrl: string }>;
}
