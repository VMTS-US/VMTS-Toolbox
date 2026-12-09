'use server'

import { revalidatePath } from "next/cache";
import { runAction, UUID_PATTERN, type ActionResult } from "@/lib/action-result";
import { TOOL_STATUSES, validateToolInput, type ToolRecord, type ToolStatus } from "@/lib/tools";
import { requireAdmin } from "@/server/auth";
import { createTool, moveTool, setToolStatus, updateTool } from "@/server/tools";

function refresh() {
  revalidatePath("/admin/tools");
  revalidatePath("/admin");
  revalidatePath("/");
}

function checkId(id: unknown): string {
  if (typeof id !== "string" || !UUID_PATTERN.test(id)) throw new Error("Unknown tool.");
  return id;
}

/** Create a tool (no id) or save an edit (id + the revision the admin started from). */
export async function saveToolAction(
  target: { id?: string; revision?: number },
  rawInput: unknown
): Promise<ActionResult<ToolRecord>> {
  const { value, errors } = validateToolInput(rawInput);
  if (!value) return { ok: false, error: "Check the highlighted fields.", fieldErrors: errors };

  return runAction(async () => {
    const { profile } = await requireAdmin();
    const tool = target.id
      ? await updateTool(checkId(target.id), Number.isInteger(target.revision) ? target.revision! : -1, value, profile.id)
      : await createTool(value, profile.id);
    refresh();
    return tool;
  });
}

export async function setToolStatusAction(id: string, status: ToolStatus): Promise<ActionResult<ToolRecord>> {
  return runAction(async () => {
    const { profile } = await requireAdmin();
    if (!TOOL_STATUSES.includes(status)) throw new Error("Unknown status.");
    const tool = await setToolStatus(checkId(id), status, profile.id);
    refresh();
    return tool;
  });
}

export async function moveToolAction(id: string, direction: "up" | "down"): Promise<ActionResult> {
  return runAction(async () => {
    await requireAdmin();
    if (direction !== "up" && direction !== "down") throw new Error("Unknown direction.");
    await moveTool(checkId(id), direction);
    refresh();
    return undefined;
  });
}
