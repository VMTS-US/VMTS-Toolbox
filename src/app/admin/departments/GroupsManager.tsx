'use client'

import { useState, useTransition } from "react";
import {
  BuildingsIcon,
  MagnifyingGlassIcon,
  PencilSimpleIcon,
  PlusIcon,
  TrashIcon,
  WarningCircleIcon,
  WarningIcon,
} from "@phosphor-icons/react";
import Dialog from "@/components/ui/Dialog";
import { Card } from "@/components/ui/Card";
import { Toast, useToast } from "@/components/ui/Toast";
import { buttonClass } from "@/components/ui/button";
import { fieldClass } from "@/components/ui/field";
import {
  cleanLabel,
  groupContains,
  normalizeLabel,
  ungroupedDepartments,
  type DepartmentGroup,
  type GroupInput,
} from "@/lib/departments";
import { deleteGroupAction, saveGroupAction } from "./actions";

type Department = { name: string; people: number };

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const peopleLabel = (n: number) => (n === 1 ? "1 person" : `${n} people`);

function Chip({ children, muted = false }: { children: React.ReactNode; muted?: boolean }) {
  return (
    <span
      className={`inline-flex max-w-full items-center gap-1 rounded-md px-1.5 py-0.5 text-xs ring-1 ring-inset ${
        muted ? "bg-vmts-background text-vmts-text-muted ring-vmts-border" : "bg-vmts-primary/5 font-medium text-vmts-primary ring-vmts-primary/10"
      }`}
    >
      <span className="truncate">{children}</span>
    </span>
  );
}

export default function GroupsManager({
  groups,
  departments,
  toolsByGroup,
  loadError,
}: {
  groups: DepartmentGroup[];
  /** Every Microsoft 365 department people have, with head counts. */
  departments: Department[];
  /** Group id -> names of the (non-retired) tools that use it. */
  toolsByGroup: Record<string, string[]>;
  loadError?: string;
}) {
  const { toast, show, dismiss } = useToast();
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<{ group: DepartmentGroup | null; add?: string } | null>(null);
  const [deleting, setDeleting] = useState<DepartmentGroup | null>(null);
  const [isDeleting, startDelete] = useTransition();

  const peopleIn = (name: string) => departments.find((d) => normalizeLabel(d.name) === normalizeLabel(name))?.people ?? 0;
  const membersOf = (group: DepartmentGroup) => {
    // Listed departments (even if nobody has signed in with them yet) plus every known one the starting word takes in.
    const names = [...group.departments];
    for (const d of departments) {
      if (groupContains(group, d.name) && !names.some((n) => normalizeLabel(n) === normalizeLabel(d.name))) names.push(d.name);
    }
    return names.sort((a, b) => a.localeCompare(b));
  };

  const ungrouped = ungroupedDepartments(
    departments.map((d) => d.name),
    groups
  );

  const q = normalizeLabel(search);
  const visible = groups.filter((group) => !q || normalizeLabel(`${group.name} ${membersOf(group).join(" ")}`).includes(q));

  const confirmDelete = () => {
    if (!deleting) return;
    const group = deleting;
    startDelete(async () => {
      const result = await deleteGroupAction(group.id);
      setDeleting(null);
      show(result.ok ? { type: "success", text: `${group.name} deleted.` } : { type: "error", text: result.error });
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-vmts-primary">Department groups</h2>
          <p className="mt-1 max-w-2xl text-sm text-vmts-text-muted">
            Microsoft 365 department names aren&rsquo;t consistent, so groups gather them under one name. Share a tool with a group and
            everyone in its departments sees it.
          </p>
        </div>
        {!loadError && (
          <button type="button" onClick={() => setEditing({ group: null })} className={buttonClass("primary", "md", "w-full shrink-0 sm:w-auto")}>
            <PlusIcon size={16} weight="bold" aria-hidden />
            Add group
          </button>
        )}
      </div>

      {loadError && (
        <p role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <WarningCircleIcon size={18} aria-hidden className="mt-0.5 shrink-0" />
          {loadError}
        </p>
      )}

      {!loadError && ungrouped.length > 0 && (
        <section aria-labelledby="ungrouped-heading" className="rounded-2xl border border-amber-200 bg-amber-50/70 px-5 py-4">
          <h3 id="ungrouped-heading" className="flex items-center gap-2 text-sm font-semibold text-amber-900">
            <WarningIcon size={18} aria-hidden />
            Not in a group: {plural(ungrouped.length, "department")}
          </h3>
          <p className="mt-1 text-sm text-amber-900/80">
            People in these only see tools shared with Everyone or with their exact department. Choose one to add it to a group.
          </p>
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {ungrouped.map((name) => (
              <li key={name}>
                <button
                  type="button"
                  onClick={() => setEditing({ group: null, add: name })}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 text-sm text-vmts-text ring-1 ring-inset ring-amber-200 transition-colors hover:ring-vmts-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vmts-accent pointer-coarse:min-h-10"
                >
                  {name}
                  <span className="text-xs text-vmts-text-muted">{peopleLabel(peopleIn(name))}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!loadError && groups.length > 0 && (
        <div className="relative sm:w-80">
          <label htmlFor="group-search" className="sr-only">
            Search groups and departments
          </label>
          <MagnifyingGlassIcon size={18} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-vmts-text-muted" />
          <input
            id="group-search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search groups or departments"
            className={`${fieldClass} w-full pl-9 pr-3`}
          />
        </div>
      )}

      {!loadError && visible.length === 0 && (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-vmts-border bg-white px-6 py-16 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-vmts-accent/10 text-vmts-accent">
            <BuildingsIcon size={24} aria-hidden />
          </span>
          <h3 className="mt-4 text-base font-medium text-vmts-text">{groups.length === 0 ? "No groups yet" : "Nothing matches"}</h3>
          <p className="mt-1 max-w-sm text-sm text-vmts-text-muted">
            {groups.length === 0
              ? "Add your first group, or run supabase/setup/seed_department_groups.sql to load the starter groups."
              : "Try a different search."}
          </p>
        </div>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-2">
        {visible.map((group) => {
          const members = membersOf(group);
          const people = members.reduce((sum, name) => sum + peopleIn(name), 0);
          const tools = toolsByGroup[group.id] ?? [];
          return (
            <Card key={group.id} className="flex flex-col">
              <div className="flex items-start justify-between gap-3 border-b border-vmts-border px-5 py-4">
                <div className="min-w-0">
                  <h3 className="truncate text-[15px] font-bold text-vmts-primary">{group.name}</h3>
                  <p className="mt-0.5 text-sm text-vmts-text-muted">
                    {plural(members.length, "department")} · {peopleLabel(people)} ·{" "}
                    {tools.length === 0 ? "no tools yet" : plural(tools.length, "tool")}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <button type="button" onClick={() => setEditing({ group })} className={buttonClass("secondary", "sm")}>
                    <PencilSimpleIcon size={14} aria-hidden />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(group)}
                    aria-label={`Delete ${group.name}`}
                    title="Delete"
                    className={buttonClass("ghost", "sm", "w-8 px-0! pointer-coarse:w-10")}
                  >
                    <TrashIcon size={16} aria-hidden />
                  </button>
                </div>
              </div>
              <div className="space-y-3 px-5 py-4">
                {group.match_prefix && (
                  <p className="text-sm text-vmts-text">
                    Every department starting with <strong className="font-semibold">&ldquo;{group.match_prefix}&rdquo;</strong>
                    {group.departments.length > 0 ? ", plus the ones listed." : "."}
                  </p>
                )}
                {members.length > 0 ? (
                  <ul className="flex flex-wrap gap-1.5" aria-label={`Departments in ${group.name}`}>
                    {members.map((name) => (
                      <li key={name} className="max-w-full">
                        <Chip muted={peopleIn(name) === 0}>{name}</Chip>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm italic text-vmts-text-muted">No one has signed in from these departments yet.</p>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      {editing && (
        <GroupForm
          group={editing.group}
          addDepartment={editing.add}
          groups={groups}
          departments={departments}
          onClose={() => setEditing(null)}
          onSaved={(saved, created) => {
            setEditing(null);
            show({ type: "success", text: created ? `${saved.name} added.` : `${saved.name} saved.` });
          }}
        />
      )}

      <Dialog
        open={!!deleting}
        onClose={() => !isDeleting && setDeleting(null)}
        title={deleting ? `Delete ${deleting.name}?` : "Delete group?"}
        description="Tools can no longer be shared with this group. People keep their Microsoft 365 department."
        footer={
          <>
            <button type="button" onClick={() => setDeleting(null)} disabled={isDeleting} className={buttonClass("secondary")}>
              Cancel
            </button>
            <button type="button" onClick={confirmDelete} disabled={isDeleting} className={buttonClass("dangerSolid")}>
              {isDeleting ? "Deleting…" : "Delete group"}
            </button>
          </>
        }
      >
        {deleting && (toolsByGroup[deleting.id]?.length ?? 0) > 0 && (
          <p className="flex items-start gap-2 rounded-lg bg-amber-50 px-3.5 py-3 text-sm text-amber-900">
            <WarningIcon size={18} aria-hidden className="mt-0.5 shrink-0" />
            {plural(toolsByGroup[deleting.id].length, "tool")} still {toolsByGroup[deleting.id].length === 1 ? "uses" : "use"} this group:{" "}
            {toolsByGroup[deleting.id].join(", ")}. Change who can see {toolsByGroup[deleting.id].length === 1 ? "it" : "them"} first.
          </p>
        )}
      </Dialog>

      <Toast toast={toast} onDismiss={dismiss} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Add or edit one group
// ---------------------------------------------------------------------------

const inputClass =
  "mt-1.5 w-full rounded-xl border border-vmts-border bg-white px-3.5 text-base text-vmts-text outline-none transition-colors placeholder:text-vmts-text-muted/80 hover:border-vmts-accent/40 focus-visible:border-vmts-accent focus-visible:ring-4 focus-visible:ring-vmts-accent/15 aria-invalid:border-red-400 md:text-sm";
const labelClass = "text-sm font-medium text-vmts-primary";
const hintClass = "mt-1 text-xs text-vmts-text-muted";

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 text-sm text-red-700">
      {message}
    </p>
  );
}

/** Mounted fresh each time it opens, so state starts from `group`. */
function GroupForm({
  group,
  addDepartment,
  groups,
  departments,
  onClose,
  onSaved,
}: {
  group: DepartmentGroup | null;
  /** A department to start ticked (from "Not in a group"). */
  addDepartment?: string;
  groups: DepartmentGroup[];
  departments: Department[];
  onClose: () => void;
  onSaved: (group: DepartmentGroup, created: boolean) => void;
}) {
  const [name, setName] = useState(group?.name ?? "");
  const [matchPrefix, setMatchPrefix] = useState(group?.match_prefix ?? "");
  const [chosen, setChosen] = useState<string[]>(group?.departments ?? (addDepartment ? [addDepartment] : []));
  const [extra, setExtra] = useState("");
  const [filter, setFilter] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, startSave] = useTransition();

  const same = (a: string, b: string) => normalizeLabel(a) === normalizeLabel(b);
  const isChosen = (dept: string) => chosen.some((d) => same(d, dept));
  const toggle = (dept: string) => setChosen((current) => (isChosen(dept) ? current.filter((d) => !same(d, dept)) : [...current, dept]));
  const byPrefix = (dept: string) => groupContains({ name, departments: [], match_prefix: cleanLabel(matchPrefix) || null }, dept);
  /** Other groups a department is already in, to show next to it. */
  const otherGroups = (dept: string) =>
    groups
      .filter((g) => g.id !== group?.id && groupContains(g, dept))
      .map((g) => g.name)
      .join(", ");

  const options = [
    ...departments.map((d) => d.name),
    ...chosen.filter((c) => !departments.some((d) => same(d.name, c))),
  ].sort((a, b) => a.localeCompare(b));
  const f = normalizeLabel(filter);
  const shown = options.filter((d) => !f || normalizeLabel(d).includes(f));

  const addExtra = () => {
    const value = cleanLabel(extra);
    if (!value) return;
    if (!isChosen(value)) setChosen((current) => [...current, value]);
    setExtra("");
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    // Ticked departments the starting word already covers don't need listing.
    const input: GroupInput = { name, matchPrefix, departments: chosen.filter((d) => !byPrefix(d)) };
    startSave(async () => {
      const result = await saveGroupAction(group ? { id: group.id, revision: group.revision } : {}, input);
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {});
        setFormError(result.error);
        return;
      }
      onSaved(result.data, !group);
    });
  };

  const described = (field: string, hint?: boolean) =>
    [hint ? `${field}-hint` : null, errors[field] ? `${field}-error` : null].filter(Boolean).join(" ") || undefined;
  const count = options.filter((d) => isChosen(d) || byPrefix(d)).length;

  return (
    <Dialog
      open
      size="lg"
      onClose={onClose}
      title={group ? `Edit ${group.name}` : "Add a department group"}
      description={group ? "Renaming updates every tool shared with this group." : "Tools can be shared with it as soon as you save."}
      footer={
        <>
          <button type="button" onClick={onClose} className={buttonClass("secondary")}>
            Cancel
          </button>
          <button type="submit" form="group-form" disabled={isSaving} className={buttonClass("primary")}>
            {isSaving ? "Saving…" : group ? "Save changes" : "Add group"}
          </button>
        </>
      }
    >
      <form id="group-form" onSubmit={submit} noValidate className="space-y-5">
        {formError && (
          <p role="alert" className="flex items-start gap-2 rounded-lg bg-red-50 px-3.5 py-3 text-sm text-red-800">
            <WarningCircleIcon size={18} aria-hidden className="mt-0.5 shrink-0" />
            {formError}
          </p>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="group-name" className={labelClass}>
              Name
            </label>
            <input
              id="group-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={60}
              required
              placeholder="e.g. Stores"
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={described("name")}
              className={`${inputClass} h-11 sm:h-10`}
            />
            <FieldError id="name-error" message={errors.name} />
          </div>
          <div>
            <label htmlFor="group-prefix" className={labelClass}>
              Starting word <span className="font-normal text-vmts-text-muted">(optional)</span>
            </label>
            <input
              id="group-prefix"
              value={matchPrefix}
              onChange={(e) => setMatchPrefix(e.target.value)}
              maxLength={40}
              placeholder="e.g. TEC"
              aria-invalid={errors.matchPrefix ? true : undefined}
              aria-describedby={described("matchPrefix", true)}
              className={`${inputClass} h-11 sm:h-10`}
            />
            <p id="matchPrefix-hint" className={hintClass}>
              Also takes in every department starting with this word, including new ones.
            </p>
            <FieldError id="matchPrefix-error" message={errors.matchPrefix} />
          </div>
        </div>

        <fieldset aria-describedby={described("departments", true)}>
          <legend className={labelClass}>Departments ({count})</legend>
          <div className="mt-1.5 rounded-lg border border-vmts-border bg-vmts-background/50 p-3">
            {options.length > 6 && (
              <div className="relative mb-2">
                <label htmlFor="group-dept-filter" className="sr-only">
                  Filter departments
                </label>
                <MagnifyingGlassIcon size={16} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-vmts-text-muted" />
                <input
                  id="group-dept-filter"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  placeholder="Filter departments"
                  className={`${inputClass} mt-0 h-9 pl-9`}
                />
              </div>
            )}
            {shown.length > 0 ? (
              <ul className="grid max-h-64 gap-1 overflow-y-auto sm:grid-cols-2">
                {shown.map((dept) => {
                  const auto = byPrefix(dept);
                  const elsewhere = otherGroups(dept);
                  return (
                    <li key={dept}>
                      <label
                        className={`flex items-start gap-2 rounded-md px-2 py-1.5 text-sm text-vmts-text ${auto ? "cursor-default" : "cursor-pointer hover:bg-white"}`}
                      >
                        <input
                          type="checkbox"
                          checked={auto || isChosen(dept)}
                          disabled={auto}
                          onChange={() => toggle(dept)}
                          className="mt-0.5 size-4 shrink-0 cursor-pointer accent-vmts-accent disabled:cursor-default"
                        />
                        <span className="min-w-0">
                          <span className="block truncate">{dept}</span>
                          {(auto || elsewhere) && (
                            <span className="block truncate text-xs text-vmts-text-muted">
                              {auto ? `Starts with “${cleanLabel(matchPrefix)}”` : `In ${elsewhere}`}
                            </span>
                          )}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="px-2 py-1.5 text-sm text-vmts-text-muted">
                {options.length === 0 ? "No departments yet. They appear once people sign in." : "No departments match."}
              </p>
            )}
            <div className="mt-2 flex gap-2 border-t border-vmts-border pt-3">
              <label htmlFor="group-extra-department" className="sr-only">
                Add a department that isn&rsquo;t listed
              </label>
              <input
                id="group-extra-department"
                value={extra}
                onChange={(e) => setExtra(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addExtra();
                  }
                }}
                placeholder="Add a department that isn’t listed"
                maxLength={100}
                className={`${inputClass} mt-0 h-9 flex-1`}
              />
              <button type="button" onClick={addExtra} className={buttonClass("secondary", "sm", "h-9")}>
                <PlusIcon size={14} aria-hidden />
                Add
              </button>
            </div>
          </div>
          <p id="departments-hint" className={hintClass}>
            Names must match Microsoft 365 (capitals don&rsquo;t matter). A department can be in more than one group.
          </p>
          <FieldError id="departments-error" message={errors.departments} />
        </fieldset>
      </form>
    </Dialog>
  );
}
