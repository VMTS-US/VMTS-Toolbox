'use client'

import React, { useActionState, useMemo, useState } from "react";
import { type Category } from "@/lib/lms-types";
import { createCategoryAction, updateCategoryAction, deleteCategoryAction } from "@/app/admin/categories/actions";
import CategoryIcon from "@/components/ui/CategoryIcon";

interface CategoryManagerProps {
  initialCategories: Category[];
  courseCountByCategoryId: Record<string, number>;
}

interface FormState {
  error?: string | null;
  success?: string | null;
  category?: Category;
  deletedCategoryId?: string;
}

const initialFormState: FormState = { error: null, success: null };

export default function CategoryManager({ initialCategories, courseCountByCategoryId }: CategoryManagerProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editCategory, setEditCategory] = useState<Category | null>(null);
  const [iconInput, setIconInput] = useState<string>("");

  const [createState, createAction, createPending] = useActionState<FormState, FormData>(createCategoryAction, initialFormState);
  const [updateState, updateAction, updatePending] = useActionState<FormState, FormData>(updateCategoryAction, initialFormState);
  const [deleteState, deleteAction, deletePending] = useActionState<FormState, FormData>(deleteCategoryAction, initialFormState);

  const isEditMode = editCategory !== null;
  const isPending = createPending || updatePending || deletePending;
  const categories = initialCategories;

  const filteredCategories = useMemo(() => {
    return categories.filter((category) => {
      const query = searchTerm.toLowerCase();
      return (
        category.name.toLowerCase().includes(query) ||
        (category.icon ?? "").toLowerCase().includes(query) ||
        (category.description ?? "").toLowerCase().includes(query)
      );
    });
  }, [categories, searchTerm]);

  const openCreateModal = () => {
    setEditCategory(null);
    setIconInput("BookOpen");
    setShowModal(true);
  };

  const openEditModal = (category: Category) => {
    setEditCategory(category);
    setIconInput(category.icon || "BookOpen");
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditCategory(null);
  };

  const activeFormAction = isEditMode ? updateAction : createAction;
  const activeFormError = isEditMode ? updateState?.error : createState?.error;
  const activeDeleteError = deleteState?.error;
  const activeSuccessMessage = createState?.success ?? updateState?.success ?? deleteState?.success;

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl bg-deep-navy p-6 text-white">
        <div className="pointer-events-none absolute right-0 bottom-0 h-40 w-80 bg-linear-to-br from-primary-blue/10 to-transparent blur-3xl" />
        <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-primary-blue">Category Administration</span>
            <h3 className="mt-1 text-lg font-black uppercase tracking-wider">Organize Course Categories</h3>
            <p className="mt-1 max-w-xl text-xs text-zinc-300">Create, edit, and remove categories with Phosphor icons that organize the training catalog.</p>
          </div>
          <button
            onClick={openCreateModal}
            className="flex h-11 cursor-pointer items-center justify-center self-start whitespace-nowrap rounded-lg bg-primary-blue px-6 text-xs font-black uppercase tracking-widest text-white transition-all hover:-translate-y-0.5 hover:bg-[#007bb5] hover:shadow-lg md:self-auto"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="mr-2">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Create Category
          </button>
        </div>
      </div>

      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm md:flex-row md:items-center">
        <div className="relative flex-1 max-w-md">
          <input
            type="text"
            placeholder="Search categories..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            className="w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 text-xs font-medium text-zinc-800 placeholder-zinc-400 transition-all focus:border-primary-blue focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-blue/10"
          />
        </div>
        <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
          {filteredCategories.length} Categories
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-[100] w-screen h-screen flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-zinc-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-200 px-8 pb-4 pt-6">
              <div>
                <h2 className="text-lg font-black uppercase tracking-wider text-deep-navy">{isEditMode ? "Edit Category" : "Create Category"}</h2>
                <p className="mt-0.5 text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                  {isEditMode ? "Update the category details below" : "Add a new category to the catalog"}
                </p>
              </div>
              <button onClick={closeModal} className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-zinc-200 text-zinc-400 transition-all hover:border-zinc-300 hover:text-zinc-600">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            {activeFormError && (
              <div className="mx-8 mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
                <p className="text-xs font-bold uppercase tracking-wider text-red-700">{activeFormError}</p>
              </div>
            )}

            {activeSuccessMessage && (
              <div className="mx-8 mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">{activeSuccessMessage}</p>
              </div>
            )}

            <form action={activeFormAction} className="space-y-6 px-8 py-6">
              {isEditMode && <input type="hidden" name="category_id" value={editCategory.id} />}
              
              <div className="space-y-1.5">
                <label htmlFor="name" className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Category Name <span className="text-red-500">*</span></label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  required
                  defaultValue={isEditMode ? editCategory.name : ""}
                  placeholder="e.g. Safety & Operations"
                  className="w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 text-xs font-medium text-zinc-800 placeholder-zinc-400 transition-all focus:border-primary-blue focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-blue/10"
                />
              </div>

              {/* Phosphor Icon Input Field */}
              <div className="space-y-1.5">
                <label htmlFor="icon" className="text-[10px] font-black uppercase tracking-widest text-zinc-500">
                  Phosphor Icon Name
                </label>
                <div className="flex items-center gap-3">
                  <div className="relative flex-1">
                    <input
                      id="icon"
                      name="icon"
                      type="text"
                      value={iconInput}
                      onChange={(e) => setIconInput(e.target.value)}
                      placeholder="e.g. ShieldCheck, BookOpen, Wrench, GraduationCap"
                      className="w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 text-xs font-medium text-zinc-800 placeholder-zinc-400 transition-all focus:border-primary-blue focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-blue/10"
                    />
                  </div>
                  {/* Live Icon Preview Pill */}
                  <div className="flex h-10 items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-[#009de0] shrink-0">
                    <CategoryIcon name={iconInput} className="w-5 h-5 text-[#009de0]" />
                    <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Preview</span>
                  </div>
                </div>
                <p className="text-[10px] text-zinc-400 font-medium">
                  Browse available icon names on the <a href="https://phosphoricons.com" target="_blank" rel="noreferrer" className="text-[#009de0] underline hover:text-[#007bb5]">Phosphor Icons site</a>.
                </p>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="description" className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Description</label>
                <textarea
                  id="description"
                  name="description"
                  rows={3}
                  defaultValue={isEditMode ? editCategory.description ?? "" : ""}
                  placeholder="Describe what belongs in this category..."
                  className="w-full resize-none rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 py-3 text-xs font-medium text-zinc-800 placeholder-zinc-400 transition-all focus:border-primary-blue focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-blue/10"
                />
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-zinc-200 pt-2">
                <button type="button" onClick={closeModal} className="h-10 rounded-lg border border-zinc-200 bg-white px-6 text-[10px] font-black uppercase tracking-wider text-zinc-500 transition-all hover:border-zinc-300 hover:text-zinc-800 cursor-pointer">
                  Cancel
                </button>
                <button type="submit" disabled={isPending} className="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary-blue px-6 text-[10px] font-black uppercase tracking-wider text-white transition-all hover:bg-[#007bb5] disabled:cursor-not-allowed disabled:bg-zinc-300">
                  {isPending ? (
                    <>
                      <span className="h-3 w-3 rounded-full border-2 border-white border-t-transparent animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                      {isEditMode ? "Save Changes" : "Create Category"}
                    </>
                  )}
                </button>
              </div>
            </form>

            {isEditMode && (
              <div className="border-t border-zinc-200 px-8 py-6 space-y-3">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Delete Category</p>
                  <p className="mt-1 text-xs text-zinc-500">
                    {courseCountByCategoryId[editCategory.id] > 0
                      ? `This category is currently used by ${courseCountByCategoryId[editCategory.id]} course(s). Reassign those courses before deleting.`
                      : "This category is not currently used by any courses."}
                  </p>
                </div>

                {activeDeleteError && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3">
                    <p className="text-xs font-bold uppercase tracking-wider text-red-700">{activeDeleteError}</p>
                  </div>
                )}

                <form action={deleteAction} className="flex items-center justify-end gap-3">
                  <input type="hidden" name="category_id" value={editCategory.id} />
                  <button
                    type="submit"
                    disabled={isPending}
                    className="h-10 rounded-lg border border-red-200 bg-white px-6 text-[10px] font-black uppercase tracking-wider text-red-700 transition-all hover:border-red-300 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Delete Category
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        {filteredCategories.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-zinc-200">
                  <th className="py-3 text-[10px] font-black uppercase tracking-widest text-zinc-400">Icon</th>
                  <th className="py-3 text-[10px] font-black uppercase tracking-widest text-zinc-400">Category</th>
                  <th className="py-3 text-[10px] font-black uppercase tracking-widest text-zinc-400">Description</th>
                  <th className="py-3 text-[10px] font-black uppercase tracking-widest text-zinc-400">Courses</th>
                  <th className="py-3 text-[10px] font-black uppercase tracking-widest text-zinc-400 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filteredCategories.map((category) => (
                  <tr key={category.id} className="transition-colors hover:bg-zinc-50/30">
                    <td className="py-4">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#009de0]/10 text-[#009de0] border border-[#009de0]/20">
                        <CategoryIcon name={category.icon} className="w-5 h-5 text-[#009de0]" />
                      </div>
                    </td>
                    <td className="py-4">
                      <p className="text-xs font-black uppercase tracking-wider text-deep-navy">{category.name}</p>
                      <p className="font-mono text-[10px] text-zinc-400">Icon: {category.icon || "BookOpen"}</p>
                    </td>
                    <td className="py-4 text-xs text-zinc-500">{category.description || "No description provided."}</td>
                    <td className="py-4 text-xs font-bold text-zinc-500">{courseCountByCategoryId[category.id] ?? 0}</td>
                    <td className="py-4 text-right">
                      <button
                        onClick={() => openEditModal(category)}
                        className="h-8 cursor-pointer rounded-lg border border-zinc-200 bg-white px-3 text-[10px] font-black uppercase tracking-wider text-zinc-500 transition-all hover:border-zinc-300 hover:text-zinc-800"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="rounded-xl border border-zinc-200 bg-zinc-50 py-12 text-center">
            <p className="font-bold uppercase tracking-wide text-zinc-500">No categories found matching the search filters</p>
          </div>
        )}
      </div>
    </div>
  );
}