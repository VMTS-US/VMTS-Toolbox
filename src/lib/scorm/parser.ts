import JSZip from "jszip";

export interface ScormPackageMetadata {
  manifestPath: string;
  launchFile: string;
  scormVersion: string;
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function extractText(manifestXml: string, tagName: string): string | null {
  const match = manifestXml.match(new RegExp(`<${tagName}[^>]*>([^<]+)</${tagName}>`, "i"));
  return match?.[1]?.trim() ?? null;
}

function getResourceMap(manifestXml: string): Map<string, string> {
  const resourceMap = new Map<string, string>();
  const resourceRegex = /<resource\b([^>]*)>/gi;
  let match: RegExpExecArray | null;

  while ((match = resourceRegex.exec(manifestXml))) {
    const attributes = match[1];
    const identifier = attributes.match(/identifier=["']([^"']+)["']/i)?.[1];
    const href = attributes.match(/href=["']([^"']+)["']/i)?.[1];

    if (identifier && href) {
      resourceMap.set(identifier, href);
    }
  }

  return resourceMap;
}

function resolveLaunchFile(manifestXml: string, zip: JSZip): string {
  const resourceMap = getResourceMap(manifestXml);
  const defaultItemIdentifier = manifestXml.match(/<item\b[^>]*identifierref=["']([^"']+)["']/i)?.[1];

  if (defaultItemIdentifier) {
    const launchFile = resourceMap.get(defaultItemIdentifier);
    if (launchFile) {
      return launchFile;
    }
  }

  const firstResource = Array.from(resourceMap.values())[0];
  if (firstResource) {
    return firstResource;
  }

  const manifestDirectory = (manifestXml.match(/<manifest\b[^>]*identifier=["']([^"']+)["']/i)?.[1] ?? "").trim();
  if (manifestDirectory) {
    const htmlCandidate = zip.file(new RegExp(`(^|/)${escapeRegExp(manifestDirectory)}/index\\.html$`, "i"))[0];
    if (htmlCandidate) {
      return htmlCandidate.name;
    }
  }

  const fallbackIndex = zip.file(/(^|\/)index\.html$/i)[0];
  if (fallbackIndex) {
    return fallbackIndex.name;
  }

  const htmlFile = zip.file(/\.html?$/i)[0];
  if (htmlFile) {
    return htmlFile.name;
  }

  return "index.html";
}

export async function inspectScormPackage(file: File): Promise<ScormPackageMetadata> {
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const manifestEntry = zip.file(/(^|\/)imsmanifest\.xml$/i)[0];

  if (!manifestEntry) {
    throw new Error("imsmanifest.xml was not found inside the ZIP archive.");
  }

  const manifestPath = manifestEntry.name;
  const manifestXml = await manifestEntry.async("text");
  const schemaVersion = extractText(manifestXml, "schemaversion") ?? "";
  const scormVersion = /2004/i.test(schemaVersion) || /2004/i.test(manifestXml) ? "2004" : "1.2";
  const launchFile = resolveLaunchFile(manifestXml, zip);

  return {
    manifestPath,
    launchFile,
    scormVersion,
  };
}