/**
 * SCORM 1.2 and SCORM 2004 Client-side API Bridge
 *
 * Provides window.API (SCORM 1.2) and window.API_1484_11 (SCORM 2004)
 * to handle runtime data exchange, track completion/scores, store bookmarks (suspend_data, location),
 * and sync progress to Supabase.
 */

import { ScormProgressUpdate } from "@/lib/lms-types";

export interface ScormBridgeConfig {
  courseId: string;
  courseVersionId?: string | null;
  initialStatus?: "In Progress" | "Completed" | "Failed";
  initialScore?: number | null;
  initialLocation?: string | null;
  initialSuspendData?: string | null;
  initialCmiData?: Record<string, string> | null;
  onStatusChange?: (update: ScormProgressUpdate) => void;
}

declare global {
  interface Window {
    API?: Record<string, unknown>;
    API_1484_11?: Record<string, unknown>;
  }
}

export function initScormApiBridge(config: ScormBridgeConfig) {
  if (typeof window === "undefined") return;

  const hasBookmarkData = Boolean(
    config.initialLocation ||
      config.initialSuspendData ||
      config.initialStatus
  );

  const parsedCmiData: Record<string, string> = {
    "cmi.core.entry": hasBookmarkData ? "resume" : "ab-initio",
    "cmi.entry": hasBookmarkData ? "resume" : "ab-initio",
    "cmi.core.lesson_mode": "normal",
    "cmi.mode": "normal",
    "cmi.core.credit": "credit",
    "cmi.credit": "credit",
  };

  if (config.initialCmiData) {
    Object.entries(config.initialCmiData).forEach(([key, val]) => {
      parsedCmiData[key.toLowerCase()] = String(val);
    });
  }

  // Internal session state
  const state = {
    initialized: false,
    terminated: false,
    status: config.initialStatus || ("In Progress" as "In Progress" | "Completed" | "Failed"),
    score: config.initialScore !== undefined ? config.initialScore : (null as number | null),
    location: config.initialLocation || "",
    suspendData: config.initialSuspendData || "",
    cmiData: parsedCmiData,
  };

  // Pre-seed CMI dictionary with bookmark & suspend data for direct LMSGetValue lookups
  if (config.initialLocation) {
    state.cmiData["cmi.core.lesson_location"] = config.initialLocation;
    state.cmiData["cmi.location"] = config.initialLocation;
  }

  if (config.initialSuspendData) {
    state.cmiData["cmi.suspend_data"] = config.initialSuspendData;
  }

  if (config.initialStatus) {
    const scorm12Status =
      config.initialStatus === "Completed"
        ? "completed"
        : config.initialStatus === "Failed"
        ? "failed"
        : "incomplete";
    state.cmiData["cmi.core.lesson_status"] = scorm12Status;
    state.cmiData["cmi.completion_status"] = scorm12Status;
  }

  if (config.initialScore !== null && config.initialScore !== undefined) {
    state.cmiData["cmi.core.score.raw"] = String(config.initialScore);
    state.cmiData["cmi.score.raw"] = String(config.initialScore);
    state.cmiData["cmi.score.scaled"] = String(config.initialScore / 100);
  }

  let saveTimer: NodeJS.Timeout | null = null;

  // Helper to persist state to backend API
  const saveProgressToBackend = async (forcedStatus?: "In Progress" | "Completed" | "Failed") => {
    // Keep Completed status if already completed
    let finalStatus = forcedStatus || state.status;
    if (state.status === "Completed" && forcedStatus !== "Completed") {
      finalStatus = "Completed";
    }

    // Notify UI listener
    if (config.onStatusChange) {
      config.onStatusChange({
        status: finalStatus,
        score: state.score,
        scorm_location: state.location,
        suspend_data: state.suspendData,
        cmi_data: state.cmiData,
      });
    }

    try {
      await fetch("/api/scorm/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        body: JSON.stringify({
          courseId: config.courseId,
          courseVersionId: config.courseVersionId,
          status: finalStatus,
          score: state.score,
          scormLocation: state.location,
          suspendData: state.suspendData,
          cmiData: state.cmiData,
        }),
      });
    } catch (err) {
      console.error("[SCORM Bridge] Error persisting progress:", err);
    }
  };

  const scheduleAutoSave = () => {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      saveProgressToBackend();
    }, 2000);
  };

  // Process SCORM 1.2 / 2004 data value changes
  const handleDataChange = (element: string, value: string) => {
    const lowerElem = element.toLowerCase();
    state.cmiData[lowerElem] = value;
    const lowerVal = (value || "").toLowerCase();

    // 1. SCORM 1.2 lesson_status & SCORM 2004 completion/success_status
    if (
      lowerElem === "cmi.core.lesson_status" ||
      lowerElem === "cmi.completion_status" ||
      lowerElem === "cmi.success_status"
    ) {
      if (lowerVal === "completed" || lowerVal === "passed") {
        state.status = "Completed";
      } else if (lowerVal === "failed") {
        state.status = "Failed";
      } else if (lowerVal === "incomplete" && state.status !== "Completed") {
        state.status = "In Progress";
      }
    }

    // 2. SCORM 1.2 score.raw & SCORM 2004 score.raw
    if (lowerElem === "cmi.core.score.raw" || lowerElem === "cmi.score.raw") {
      const parsed = parseFloat(value);
      if (!isNaN(parsed)) {
        state.score = parsed;
      }
    }

    // 3. SCORM 2004 scaled score (0.0 to 1.0 -> 0% to 100%)
    if (lowerElem === "cmi.score.scaled") {
      const parsedScaled = parseFloat(value);
      if (!isNaN(parsedScaled)) {
        state.score = Math.round(parsedScaled * 100);
      }
    }

    // 4. SCORM 1.2 lesson_location & SCORM 2004 location (Bookmarking)
    if (lowerElem === "cmi.core.lesson_location" || lowerElem === "cmi.location") {
      state.location = value;
    }

    // 5. SCORM 1.2 & 2004 suspend_data
    if (lowerElem === "cmi.suspend_data") {
      state.suspendData = value;
    }

    scheduleAutoSave();
  };

  const apiObject12 = {
    LMSInitialize: (_param?: string) => {
      void _param;
      console.log("[SCORM 1.2 Bridge] LMSInitialize");
      state.initialized = true;
      state.terminated = false;
      const initialStatus = state.status === "Completed" ? "Completed" : "In Progress";
      saveProgressToBackend(initialStatus);
      return "true";
    },
    LMSGetValue: (element: string) => {
      console.log("[SCORM 1.2 Bridge] LMSGetValue", element);
      return state.cmiData[element.toLowerCase()] || "";
    },
    LMSSetValue: (element: string, value: string) => {
      console.log("[SCORM 1.2 Bridge] LMSSetValue", element, value);
      handleDataChange(element, value);
      return "true";
    },
    LMSCommit: (_param?: string) => {
      void _param;
      console.log("[SCORM 1.2 Bridge] LMSCommit");
      saveProgressToBackend();
      return "true";
    },
    LMSFinish: (_param?: string) => {
      void _param;
      console.log("[SCORM 1.2 Bridge] LMSFinish");
      state.terminated = true;
      saveProgressToBackend();
      return "true";
    },
    LMSGetLastError: () => "0",
    LMSGetErrorString: () => "No error",
    LMSGetDiagnostic: () => "No error",
  };

  const apiObject2004 = {
    Initialize: (_param?: string) => {
      void _param;
      console.log("[SCORM 2004 Bridge] Initialize");
      state.initialized = true;
      state.terminated = false;
      const initialStatus = state.status === "Completed" ? "Completed" : "In Progress";
      saveProgressToBackend(initialStatus);
      return "true";
    },
    GetValue: (element: string) => {
      console.log("[SCORM 2004 Bridge] GetValue", element);
      return state.cmiData[element.toLowerCase()] || "";
    },
    SetValue: (element: string, value: string) => {
      console.log("[SCORM 2004 Bridge] SetValue", element, value);
      handleDataChange(element, value);
      return "true";
    },
    Commit: (_param?: string) => {
      void _param;
      console.log("[SCORM 2004 Bridge] Commit");
      saveProgressToBackend();
      return "true";
    },
    Terminate: (_param?: string) => {
      void _param;
      console.log("[SCORM 2004 Bridge] Terminate");
      state.terminated = true;
      saveProgressToBackend();
      return "true";
    },
    GetLastError: () => "0",
    GetErrorString: () => "No error",
    GetDiagnostic: () => "No error",
  };

  // Mount API objects on window, window.parent, and window.top for universal SCORM discovery
  window.API = apiObject12;
  window.API_1484_11 = apiObject2004;

  if (window.parent && window.parent !== window) {
    try {
      window.parent.API = apiObject12;
      window.parent.API_1484_11 = apiObject2004;
    } catch {
      // Ignore cross-origin frame restriction if any
    }
  }

  if (window.top && window.top !== window) {
    try {
      window.top.API = apiObject12;
      window.top.API_1484_11 = apiObject2004;
    } catch {
      // Ignore cross-origin frame restriction if any
    }
  }

  // Page unload & visibility change listeners to ensure progress is saved on tab close / exit
  const handlePageUnload = () => {
    saveProgressToBackend();
  };

  window.addEventListener("beforeunload", handlePageUnload);
  window.addEventListener("pagehide", handlePageUnload);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      saveProgressToBackend();
    }
  });
}
