'use server'

import { revalidatePath } from "next/cache";
import { runAction, UUID_PATTERN, type ActionResult } from "@/lib/action-result";
import { requireAdmin } from "@/server/auth";
import { resolveAccessRequest, type RequestStatus } from "@/server/tools";

const STATUSES: RequestStatus[] = ["open", "done", "declined"];

export async function resolveRequestAction(id: string, status: RequestStatus): Promise<ActionResult> {
  return runAction(async () => {
    const { profile } = await requireAdmin();
    if (typeof id !== "string" || !UUID_PATTERN.test(id)) throw new Error("Unknown request.");
    if (!STATUSES.includes(status)) throw new Error("Unknown status.");
    await resolveAccessRequest(id, status, profile.id);
    revalidatePath("/admin/requests");
    revalidatePath("/admin");
    return undefined;
  });
}
