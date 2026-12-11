'use server'

import { revalidatePath } from "next/cache";
import { runAction, UUID_PATTERN, type ActionResult } from "@/lib/action-result";
import { validateGroupInput, type DepartmentGroup } from "@/lib/departments";
import { requireAdmin } from "@/server/auth";
import { createGroup, deleteGroup, updateGroup } from "@/server/departments";

function refresh() {
  revalidatePath("/admin/departments");
  revalidatePath("/admin/tools");
  revalidatePath("/");
  revalidatePath("/profile");
}

function checkId(id: unknown): string {
  if (typeof id !== "string" || !UUID_PATTERN.test(id)) throw new Error("Unknown group.");
  return id;
}

/** Create a group (no id) or save an edit (id + the revision the admin started from). */
export async function saveGroupAction(
  target: { id?: string; revision?: number },
  rawInput: unknown
): Promise<ActionResult<DepartmentGroup>> {
  const { value, errors } = validateGroupInput(rawInput);
  if (!value) return { ok: false, error: "Check the highlighted fields.", fieldErrors: errors };

  return runAction(async () => {
    const { profile } = await requireAdmin();
    const group = target.id
      ? await updateGroup(checkId(target.id), Number.isInteger(target.revision) ? target.revision! : -1, value, profile.id)
      : await createGroup(value, profile.id);
    refresh();
    return group;
  });
}

export async function deleteGroupAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    await requireAdmin();
    await deleteGroup(checkId(id));
    refresh();
    return undefined;
  });
}
