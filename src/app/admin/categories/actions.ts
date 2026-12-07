'use server'

import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { revalidatePath } from "next/cache";

interface CategoryActionState {
  error?: string | null;
  success?: string | null;
  category?: {
    id: string;
    name: string;
    slug: string;
    description?: string | null;
    created_at?: string;
    updated_at?: string;
  };
  deletedCategoryId?: string;
}

function getField(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function createCategoryAction(
  prevState: CategoryActionState,
  formData: FormData
): Promise<CategoryActionState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Authentication required to create a category." };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .or(`auth_user_id.eq.${user.id},id.eq.${user.id}`)
    .maybeSingle();

  if (profile?.role !== "admin") {
    return { error: "Admin access required." };
  }

  const adminClient = createAdminClient();

  const name = getField(formData, "name");
  const icon = getField(formData, "icon");
  const description = getField(formData, "description");

  if (!name) {
    return { error: "Category name is required." };
  }

  const { data, error } = await adminClient.from("categories").insert({
    name,
    icon: icon || null,
    description: description || null,
  }).select("*").maybeSingle();

  if (error || !data) {
    if (error && (error.code === "PGRST204" || error.message.includes("schema cache") || error.message.includes("icon"))) {
      const { data: fallbackData, error: fallbackError } = await adminClient.from("categories").insert({
        name,
        description: description || null,
      }).select("*").maybeSingle();

      if (fallbackError || !fallbackData) {
        return { error: fallbackError?.message || "Failed to create category." };
      }

      revalidatePath("/admin/categories");
      revalidatePath("/admin/courses");
      revalidatePath("/courses");
      revalidatePath("/");

      return {
        success: "Category created (Run SQL migration to enable custom icons).",
        category: {
          ...fallbackData,
          slug: toSlug(fallbackData.name || fallbackData.id),
        },
      };
    }
    return { error: error?.message || "Failed to create category." };
  }

  revalidatePath("/admin/categories");
  revalidatePath("/admin/courses");
  revalidatePath("/courses");
  revalidatePath("/");

  return {
    success: "Category created successfully.",
    category: {
      ...data,
      slug: toSlug(data.name || data.id),
    },
  };
}

export async function updateCategoryAction(
  prevState: CategoryActionState,
  formData: FormData
): Promise<CategoryActionState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Authentication required to update a category." };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .or(`auth_user_id.eq.${user.id},id.eq.${user.id}`)
    .maybeSingle();

  if (profile?.role !== "admin") {
    return { error: "Admin access required." };
  }

  const adminClient = createAdminClient();

  const categoryId = getField(formData, "category_id");
  const name = getField(formData, "name");
  const icon = getField(formData, "icon");
  const description = getField(formData, "description");

  if (!categoryId) {
    return { error: "Category ID is required." };
  }

  if (!name) {
    return { error: "Category name is required." };
  }

  const { data, error } = await adminClient
    .from("categories")
    .update({
      name,
      icon: icon || null,
      description: description || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", categoryId)
    .select("*")
    .maybeSingle();

  if (error || !data) {
    if (error && (error.code === "PGRST204" || error.message.includes("schema cache") || error.message.includes("icon"))) {
      const { data: fallbackData, error: fallbackError } = await adminClient
        .from("categories")
        .update({
          name,
          description: description || null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", categoryId)
        .select("*")
        .maybeSingle();

      if (fallbackError || !fallbackData) {
        return { error: fallbackError?.message || "Failed to update category." };
      }

      revalidatePath("/admin/categories");
      revalidatePath("/admin/courses");
      revalidatePath("/courses");
      revalidatePath("/");

      return {
        success: "Category updated (Run SQL migration to enable custom icons).",
        category: {
          ...fallbackData,
          slug: toSlug(fallbackData.name || fallbackData.id),
        },
      };
    }
    return { error: error?.message || "Failed to update category." };
  }

  revalidatePath("/admin/categories");
  revalidatePath("/admin/courses");
  revalidatePath("/courses");
  revalidatePath("/");

  return {
    success: "Category updated successfully.",
    category: {
      ...data,
      slug: toSlug(data.name || data.id),
    },
  };
}

export async function deleteCategoryAction(
  prevState: CategoryActionState,
  formData: FormData
): Promise<CategoryActionState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Authentication required to delete a category." };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .or(`auth_user_id.eq.${user.id},id.eq.${user.id}`)
    .maybeSingle();

  if (profile?.role !== "admin") {
    return { error: "Admin access required." };
  }

  const adminClient = createAdminClient();

  const categoryId = getField(formData, "category_id");

  if (!categoryId) {
    return { error: "Category ID is required." };
  }

  const { count, error: countError } = await adminClient
    .from("courses")
    .select("id", { count: "exact", head: true })
    .eq("category_id", categoryId);

  if (countError) {
    return { error: countError.message };
  }

  if ((count ?? 0) > 0) {
    return { error: "Reassign or remove the category from courses before deleting it." };
  }

  const { error } = await adminClient.from("categories").delete().eq("id", categoryId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/admin/categories");
  revalidatePath("/admin/courses");
  revalidatePath("/courses");
  revalidatePath("/");

  return { success: "Category deleted successfully.", deletedCategoryId: categoryId };
}