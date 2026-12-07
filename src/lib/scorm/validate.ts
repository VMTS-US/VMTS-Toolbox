import { inspectScormPackage } from "./parser";

export interface ScormValidationResult {
  isValid: boolean;
  errors: string[];
  metadata?: {
    manifestPath: string;
    launchFile: string;
    scormVersion: string;
  };
}

export async function validateScormPackage(file: File): Promise<ScormValidationResult> {
  const errors: string[] = [];

  if (!file.name.toLowerCase().endsWith(".zip")) {
    errors.push("SCORM packages must be uploaded as ZIP files.");
  }

  try {
    const metadata = await inspectScormPackage(file);
    return {
      isValid: true,
      errors,
      metadata,
    };
  } catch (error) {
    errors.push(error instanceof Error ? error.message : "Unable to inspect the SCORM package.");
    return {
      isValid: false,
      errors,
    };
  }
}