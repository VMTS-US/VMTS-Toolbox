'use server'

import { revalidatePath } from "next/cache";
import { runAction, UUID_PATTERN, type ActionResult } from "@/lib/action-result";
import { requireUser } from "@/server/auth";
import { createAccessRequest, recordVisit, setFavorite } from "@/server/tools";

function checkId(toolId: unknown): string {
  if (typeof toolId !== "string" || !UUID_PATTERN.test(toolId)) throw new Error("Unknown tool.");
  return toolId;
}

export async function setFavoriteAction(toolId: string, favorite: boolean): Promise<ActionResult> {
  return runAction(async () => {
    const { profile, isAdmin } = await requireUser();
    await setFavorite(profile, isAdmin, checkId(toolId), favorite === true);
    return undefined;
  });
}

/** Called when someone opens a tool, for "Recently used". The page doesn't wait for it. */
export async function recordToolOpenAction(toolId: string): Promise<ActionResult> {
  return runAction(async () => {
    const { profile, isAdmin } = await requireUser();
    await recordVisit(profile, isAdmin, checkId(toolId));
    return undefined;
  });
}

export async function requestAccessAction(message: string): Promise<ActionResult> {
  const text = typeof message === "string" ? message.trim() : "";
  if (!text) return { ok: false, error: "Tell us which tool you need.", fieldErrors: { message: "Tell us which tool you need." } };
  if (text.length > 1000) return { ok: false, error: "Keep it under 1,000 characters.", fieldErrors: { message: "Keep it under 1,000 characters." } };
  return runAction(async () => {
    const { profile } = await requireUser();
    await createAccessRequest(profile.id, text);
    revalidatePath("/admin");
    revalidatePath("/admin/requests");
    return undefined;
  });
}
