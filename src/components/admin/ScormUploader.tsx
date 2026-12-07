'use client'

import React, { useState, useCallback } from "react";
import JSZip from "jszip";
import { type CourseVersion } from "@/lib/lms-types";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** 3.75 MB — must be a multiple of 320 KiB per Microsoft Graph API requirements */
const CHUNK_SIZE = 3_932_160;

/** Maximum file size we accept on the client (500 MB) */
const MAX_FILE_SIZE_BYTES = 500 * 1024 * 1024;

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ScormUploaderProps {
  courseId: string;
  hasExistingPackage: boolean;
  onUploaded: (version: CourseVersion) => void;
}

interface ScormBrowserMetadata {
  scormVersion: string;
  launchFile: string;
}

// ---------------------------------------------------------------------------
// Browser-side SCORM validation (replaces server-side validateScormPackage)
// ---------------------------------------------------------------------------

async function validateScormZipInBrowser(
  file: File
): Promise<{ isValid: boolean; metadata?: ScormBrowserMetadata; error?: string }> {
  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(file);
  } catch {
    return { isValid: false, error: "The file could not be read as a ZIP archive." };
  }

  // Look for imsmanifest.xml (SCORM 1.2 / 2004)
  const manifestFile = zip.file("imsmanifest.xml");
  if (!manifestFile) {
    return {
      isValid: false,
      error: "No imsmanifest.xml found. This does not appear to be a valid SCORM package.",
    };
  }

  let manifestText: string;
  try {
    manifestText = await manifestFile.async("text");
  } catch {
    return { isValid: false, error: "Could not read imsmanifest.xml inside the ZIP." };
  }

  // Detect SCORM version from the manifest XML
  let scormVersion = "1.2";
  if (manifestText.includes("adlcp:scormtype") || manifestText.includes("adlcp:scormType")) {
    scormVersion = "1.2";
  }
  if (
    manifestText.includes("http://www.adlnet.org/xsd/adlcp_v1p3") ||
    manifestText.includes("adlcp_v1p3") ||
    manifestText.includes("cam_v1p3")
  ) {
    scormVersion = "2004";
  }

  // Extract the launch file (href of the first <resource> with adlcp:scormtype="sco")
  let launchFile = "index.html";
  const hrefMatch = manifestText.match(/href="([^"]+\.html?)"/i);
  if (hrefMatch?.[1]) {
    launchFile = hrefMatch[1];
  }

  return {
    isValid: true,
    metadata: { scormVersion, launchFile },
  };
}

// ---------------------------------------------------------------------------
// Chunked direct-to-SharePoint uploader
// ---------------------------------------------------------------------------

async function uploadToSharePointSession(
  uploadUrl: string,
  file: File,
  onProgress: (percent: number) => void
): Promise<void> {
  const totalSize = file.size;
  let offset = 0;

  while (offset < totalSize) {
    const end = Math.min(offset + CHUNK_SIZE, totalSize);
    const chunk = file.slice(offset, end);

    const response = await fetch(uploadUrl, {
      method: "PUT",
      headers: {
        "Content-Length": String(end - offset),
        "Content-Range": `bytes ${offset}-${end - 1}/${totalSize}`,
      },
      body: chunk,
    });

    // 202 = chunk accepted, 200/201 = upload complete
    if (!response.ok && response.status !== 202) {
      const errorText = await response.text();
      throw new Error(`SharePoint upload failed at byte ${offset}: ${errorText}`);
    }

    offset = end;
    onProgress(Math.round((offset / totalSize) * 100));
  }
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function ScormUploader({ courseId, hasExistingPackage, onUploaded }: ScormUploaderProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStage, setUploadStage] = useState<"idle" | "validating" | "registering" | "uploading" | "done">("idle");
  const [detectedInfo, setDetectedInfo] = useState<{
    scormVersion?: string;
    launchFile?: string;
    versionNumber?: string;
  } | null>(null);

  const resetMessages = useCallback(() => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setDetectedInfo(null);
    setUploadProgress(0);
    setUploadStage("idle");
  }, []);

  const handleFile = useCallback((file: File) => {
    resetMessages();

    const isZip = file.name.toLowerCase().endsWith(".zip") || file.type === "application/zip";
    const isVideo = /\.(mp4|webm|mov|m4v|mkv|avi)$/i.test(file.name) || file.type.startsWith("video/");
    const isPdf = /\.pdf$/i.test(file.name) || file.type === "application/pdf";

    if (!isZip && !isVideo && !isPdf) {
      setErrorMessage("Please select a valid SCORM ZIP package, Video (.mp4, .webm), or PDF Document (.pdf).");
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setErrorMessage(`File is too large (${(file.size / (1024 * 1024)).toFixed(0)} MB). Maximum allowed size is 500 MB.`);
      return;
    }

    setSelectedFile(file);
  }, [resetMessages]);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") setDragActive(true);
    else if (e.type === "dragleave") setDragActive(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files?.[0]) handleFile(e.dataTransfer.files[0]);
  }, [handleFile]);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) handleFile(e.target.files[0]);
  }, [handleFile]);

  const handleUpload = async () => {
    if (!selectedFile || isUploading) return;

    setIsUploading(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    setUploadProgress(0);

    try {
      const isVideo = /\.(mp4|webm|mov|m4v|mkv|avi)$/i.test(selectedFile.name) || selectedFile.type.startsWith("video/");
      const isPdf = /\.pdf$/i.test(selectedFile.name) || selectedFile.type === "application/pdf";

      // ── Step 1: Browser-side SCORM validation ─────────────────────────────
      let scormMetadata: ScormBrowserMetadata | undefined;
      if (!isVideo && !isPdf) {
        setUploadStage("validating");
        const validation = await validateScormZipInBrowser(selectedFile);
        if (!validation.isValid || !validation.metadata) {
          setErrorMessage(validation.error ?? "Invalid SCORM package.");
          return;
        }
        scormMetadata = validation.metadata;
      }

      // ── Step 2: Register version & get SharePoint upload session URL ───────
      setUploadStage("registering");
      const response = await fetch("/api/scorm/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId,
          fileName: selectedFile.name,
          fileSize: selectedFile.size,
          contentType: selectedFile.type || "application/octet-stream",
          metadata: scormMetadata,
        }),
      });

      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload?.error ?? "Upload registration failed.");
      }

      const { version, uploadUrl } = payload;

      // ── Step 3: Upload file directly to SharePoint in chunks ──────────────
      setUploadStage("uploading");
      await uploadToSharePointSession(uploadUrl, selectedFile, (percent) => {
        setUploadProgress(percent);
      });

      // ── Done ──────────────────────────────────────────────────────────────
      setUploadStage("done");
      setDetectedInfo({
        scormVersion: version.scorm_version,
        launchFile: version.launch_file,
        versionNumber: version.version_number,
      });
      setSuccessMessage("Course package uploaded and version created successfully.");
      onUploaded(version);
      setSelectedFile(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to upload package.";
      setErrorMessage(message);
    } finally {
      setIsUploading(false);
      if (uploadStage !== "done") setUploadStage("idle");
    }
  };

  // ── Stage label helper ────────────────────────────────────────────────────
  const stageLabel = () => {
    if (uploadStage === "validating") return "Validating SCORM...";
    if (uploadStage === "registering") return "Registering version...";
    if (uploadStage === "uploading") return `Uploading... ${uploadProgress}%`;
    return hasExistingPackage ? "Upload New Version" : "Upload Course Material";
  };

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-4">
      <div>
        <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Upload Workflow</p>
        <h4 className="mt-1 text-sm font-black uppercase tracking-wider text-deep-navy">
          {hasExistingPackage ? "Upload New Version (SCORM, Video, or PDF)" : "Upload Course Media (SCORM, Video, or PDF)"}
        </h4>
      </div>

      {/* Drag-and-Drop Zone */}
      <div
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        className={`relative flex min-h-44 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 text-center transition-all ${
          dragActive
            ? "border-primary-blue bg-primary-blue/5 scale-[1.01]"
            : selectedFile
              ? "border-primary-blue bg-primary-blue/5"
              : "border-zinc-200 bg-zinc-50/50 hover:border-zinc-300 hover:bg-zinc-50"
        }`}
      >
        <label className="flex w-full h-full min-h-44 cursor-pointer flex-col items-center justify-center">
          <input
            type="file"
            accept=".zip,application/zip,video/mp4,video/webm,video/quicktime,video/x-m4v,video/*,.pdf,application/pdf"
            className="hidden"
            onChange={handleFileInput}
            disabled={isUploading}
          />

          <span className={`mb-3 flex h-12 w-12 items-center justify-center rounded-full transition-colors ${
            dragActive ? "bg-primary-blue/20 text-primary-blue" : "bg-primary-blue/10 text-primary-blue"
          }`}>
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" />
            </svg>
          </span>

          {selectedFile ? (
            <>
              <span className="text-xs font-black uppercase tracking-wider text-deep-navy">
                {selectedFile.name}
              </span>
              <span className="mt-1 text-[10px] font-medium text-zinc-400">
                {(selectedFile.size / (1024 * 1024)).toFixed(1)} MB — Click or drag to replace
              </span>
            </>
          ) : (
            <>
              <span className="text-xs font-black uppercase tracking-wider text-deep-navy">
                {dragActive ? "Drop course file here" : "Drag & Drop SCORM, Video, or PDF"}
              </span>
              <span className="mt-1 text-[10px] font-medium text-zinc-400">
                or click to browse files on your device
              </span>
              <span className="mt-2 text-[10px] text-zinc-400 italic">
                Supports SCORM 1.2/2004 ZIP, Video (.mp4, .webm), and PDF (.pdf)
              </span>
            </>
          )}
        </label>
      </div>

      {/* Upload Progress Bar */}
      {isUploading && uploadStage === "uploading" && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Uploading to SharePoint</span>
            <span className="text-[10px] font-black text-primary-blue">{uploadProgress}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-100">
            <div
              className="h-full rounded-full bg-primary-blue transition-all duration-300"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* Error Message */}
      {errorMessage && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-bold uppercase tracking-wider text-red-700">
          {errorMessage}
        </div>
      )}

      {/* Success Message */}
      {successMessage && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold uppercase tracking-wider text-emerald-700">
          {successMessage}
        </div>
      )}

      {/* Detected Version Info */}
      {detectedInfo && (
        <div className="rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-xs space-y-1">
          <p className="font-bold text-deep-navy">Detected Version: v{detectedInfo.versionNumber}</p>
          <p className="text-zinc-500">
            Media Type:{" "}
            {detectedInfo.scormVersion
              ? detectedInfo.scormVersion.startsWith("SCORM")
                ? detectedInfo.scormVersion
                : detectedInfo.scormVersion.includes("Video") || detectedInfo.scormVersion.includes("PDF")
                  ? detectedInfo.scormVersion
                  : `SCORM ${detectedInfo.scormVersion}`
              : "Unknown"}
          </p>
          <p className="font-mono text-[10px] text-zinc-400">Launch File: {detectedInfo.launchFile}</p>
        </div>
      )}

      {/* Upload Button */}
      <button
        type="button"
        onClick={handleUpload}
        disabled={!selectedFile || isUploading}
        className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary-blue px-4 text-[10px] font-black uppercase tracking-wider text-white transition-all hover:bg-[#007bb5] disabled:cursor-not-allowed disabled:bg-zinc-300"
      >
        {isUploading ? (
          <>
            <span className="h-3 w-3 rounded-full border-2 border-white border-t-transparent animate-spin" />
            {stageLabel()}
          </>
        ) : (
          <>
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" />
            </svg>
            {hasExistingPackage ? "Upload New Version" : "Upload Course Material"}
          </>
        )}
      </button>
    </div>
  );
}