'use client'

import Link from "next/link";
import { useState, useTransition } from "react";
import { PlusIcon, WarningCircleIcon } from "@phosphor-icons/react";
import Dialog from "@/components/ui/Dialog";
import { buttonClass } from "@/components/ui/button";
import { TOOL_ICONS } from "@/components/tools/tool-icons";
import {
  EVERYONE_SECTION,
  TOOL_ICON_KEYS,
  TOOL_STATUS_LABELS,
  TOOL_STATUSES,
  normalizeLabel,
  type ToolInput,
  type ToolKind,
  type ToolRecord,
  type ToolStatus,
} from "@/lib/tools";
import { saveToolAction } from "./actions";

export const QUICK_LINKS_SECTION = "Quick links";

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

const pickerHeading = "px-2 text-xs font-semibold uppercase tracking-wide text-vmts-text-muted";

function PickerOption({ label, checked, onChange }: { label: string; checked: boolean; onChange: () => void }) {
  return (
    <li>
      <label className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm text-vmts-text hover:bg-white">
        <input type="checkbox" checked={checked} onChange={onChange} className="size-4 cursor-pointer accent-vmts-accent" />
        <span className="truncate">{label}</span>
      </label>
    </li>
  );
}

/** Add or edit one tool or quick link. Mounted fresh each time it opens, so state starts from `tool`. */
export default function ToolForm({
  tool,
  sections,
  groups,
  departments,
  defaultSection,
  onClose,
  onSaved,
}: {
  tool: ToolRecord | null;
  sections: string[];
  /** Department group names (each covers several Microsoft 365 departments). */
  groups: string[];
  /** Single Microsoft 365 departments. */
  departments: string[];
  defaultSection?: string;
  onClose: () => void;
  onSaved: (tool: ToolRecord, created: boolean) => void;
}) {
  const [kind, setKind] = useState<ToolKind>(tool?.kind ?? "tool");
  const [name, setName] = useState(tool?.name ?? "");
  const [section, setSection] = useState(
    tool && tool.kind === "tool" ? tool.section : defaultSection && defaultSection !== QUICK_LINKS_SECTION ? defaultSection : EVERYONE_SECTION
  );
  const [url, setUrl] = useState(tool?.url ?? "");
  const [description, setDescription] = useState(tool?.description ?? "");
  const [icon, setIcon] = useState(tool?.icon ?? "wrench");
  const [status, setStatus] = useState<ToolStatus>(tool?.status ?? "live");
  const [networkOnly, setNetworkOnly] = useState(tool?.network_only ?? true);
  const [limited, setLimited] = useState((tool?.audience_departments.length ?? 0) > 0);
  const [chosen, setChosen] = useState<string[]>(tool?.audience_departments ?? []);
  const [extraDepartment, setExtraDepartment] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, startSave] = useTransition();

  const isChosen = (dept: string) => chosen.some((d) => normalizeLabel(d) === normalizeLabel(dept));
  const toggleDepartment = (dept: string) =>
    setChosen((current) => (isChosen(dept) ? current.filter((d) => normalizeLabel(d) !== normalizeLabel(dept)) : [...current, dept]));
  const isGroup = (value: string) => groups.some((g) => normalizeLabel(g) === normalizeLabel(value));
  const departmentOptions = [
    ...departments.filter((d) => !isGroup(d)),
    ...chosen.filter((d) => !isGroup(d) && !departments.some((k) => normalizeLabel(k) === normalizeLabel(d))),
  ];

  const addExtraDepartment = () => {
    const value = extraDepartment.trim().replace(/\s+/g, " ");
    if (!value) return;
    if (!isChosen(value)) setChosen((current) => [...current, value]);
    setExtraDepartment("");
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    if (limited && chosen.length === 0) {
      setErrors({ departments: "Pick at least one group or department, or choose Everyone." });
      return;
    }
    const input: ToolInput = {
      name,
      description,
      url,
      kind,
      section: kind === "link" ? QUICK_LINKS_SECTION : section,
      icon,
      status,
      networkOnly,
      departments: limited ? chosen : [],
    };
    startSave(async () => {
      const result = await saveToolAction(tool ? { id: tool.id, revision: tool.revision } : {}, input);
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {});
        setFormError(result.error);
        return;
      }
      onSaved(result.data, !tool);
    });
  };

  const described = (field: string, hint?: boolean) =>
    [hint ? `${field}-hint` : null, errors[field] ? `${field}-error` : null].filter(Boolean).join(" ") || undefined;

  return (
    <Dialog
      open
      size="lg"
      onClose={onClose}
      title={tool ? `Edit ${tool.name}` : "Add a tool or link"}
      description={tool ? undefined : "It shows on the dashboard as soon as you save."}
      footer={
        <>
          <button type="button" onClick={onClose} className={buttonClass("secondary")}>
            Cancel
          </button>
          <button type="submit" form="tool-form" disabled={isSaving} className={buttonClass("primary")}>
            {isSaving ? "Saving…" : tool ? "Save changes" : "Add"}
          </button>
        </>
      }
    >
      <form id="tool-form" onSubmit={submit} noValidate className="space-y-5">
        {formError && (
          <p role="alert" className="flex items-start gap-2 rounded-lg bg-red-50 px-3.5 py-3 text-sm text-red-800">
            <WarningCircleIcon size={18} aria-hidden className="mt-0.5 shrink-0" />
            {formError}
          </p>
        )}

        <fieldset>
          <legend className={labelClass}>Type</legend>
          <div className="mt-1.5 grid grid-cols-1 gap-2 xs:grid-cols-2">
            {(
              [
                ["tool", "Tool", "A tile in a section of the dashboard"],
                ["link", "Quick link", "A small link in the row at the top"],
              ] as const
            ).map(([value, label, hint]) => (
              <label
                key={value}
                className={`cursor-pointer rounded-lg border px-3.5 py-2.5 transition-colors has-focus-visible:ring-2 has-focus-visible:ring-vmts-accent ${
                  kind === value ? "border-vmts-accent bg-vmts-accent/5" : "border-vmts-border hover:border-vmts-accent/40"
                }`}
              >
                <input type="radio" name="kind" value={value} checked={kind === value} onChange={() => setKind(value)} className="sr-only" />
                <span className="block text-sm font-medium text-vmts-text">{label}</span>
                <span className="block text-xs text-vmts-text-muted">{hint}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className={kind === "link" ? "sm:col-span-2" : ""}>
            <label htmlFor="tool-name" className={labelClass}>
              Name
            </label>
            <input
              id="tool-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
              required
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={described("name")}
              className={`${inputClass} h-11 sm:h-10`}
            />
            <FieldError id="name-error" message={errors.name} />
          </div>
          {kind === "tool" && (
            <div>
              <label htmlFor="tool-section" className={labelClass}>
                Section
              </label>
              <input
                id="tool-section"
                list="tool-sections"
                value={section}
                onChange={(e) => setSection(e.target.value)}
                maxLength={60}
                aria-invalid={errors.section ? true : undefined}
                aria-describedby={described("section", true)}
                className={`${inputClass} h-11 sm:h-10`}
              />
              <datalist id="tool-sections">
                {sections.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
              <p id="section-hint" className={hintClass}>
                The heading it sits under. Pick one or type a new one.
              </p>
              <FieldError id="section-error" message={errors.section} />
            </div>
          )}
        </div>

        <div>
          <label htmlFor="tool-url" className={labelClass}>
            Web address
          </label>
          <input
            id="tool-url"
            type="url"
            inputMode="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://"
            aria-invalid={errors.url ? true : undefined}
            aria-describedby={described("url", true)}
            className={`${inputClass} h-11 sm:h-10`}
          />
          <p id="url-hint" className={hintClass}>
            Leave it blank for a tool that&rsquo;s coming soon.
          </p>
          <FieldError id="url-error" message={errors.url} />
        </div>

        <div>
          <label htmlFor="tool-description" className={labelClass}>
            Description <span className="font-normal text-vmts-text-muted">(optional)</span>
          </label>
          <textarea
            id="tool-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            maxLength={200}
            aria-invalid={errors.description ? true : undefined}
            aria-describedby={described("description", true)}
            className={`${inputClass} resize-y py-2.5`}
          />
          <p id="description-hint" className={hintClass}>
            One short line about what it&rsquo;s for. {description.length}/200
          </p>
          <FieldError id="description-error" message={errors.description} />
        </div>

        <fieldset>
          <legend className={labelClass}>Icon</legend>
          <div role="radiogroup" className="mt-1.5 grid grid-cols-[repeat(auto-fill,minmax(2.5rem,1fr))] gap-1.5">
            {TOOL_ICON_KEYS.map((key) => {
              const { icon: IconOption, label } = TOOL_ICONS[key];
              const selected = icon === key;
              return (
                <label
                  key={key}
                  title={label}
                  className={`flex aspect-square cursor-pointer items-center justify-center rounded-lg border transition-colors has-focus-visible:ring-2 has-focus-visible:ring-vmts-accent ${
                    selected ? "border-vmts-accent bg-vmts-accent text-white" : "border-vmts-border text-vmts-text-muted hover:border-vmts-accent/40 hover:text-vmts-primary"
                  }`}
                >
                  <input type="radio" name="icon" value={key} checked={selected} onChange={() => setIcon(key)} className="sr-only" />
                  <IconOption size={18} weight={selected ? "fill" : "regular"} aria-hidden />
                  <span className="sr-only">{label}</span>
                </label>
              );
            })}
          </div>
          <FieldError id="icon-error" message={errors.icon} />
        </fieldset>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="tool-status" className={labelClass}>
              Status
            </label>
            <select
              id="tool-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as ToolStatus)}
              className={`${inputClass} h-11 cursor-pointer sm:h-10`}
            >
              {TOOL_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {TOOL_STATUS_LABELS[s]}
                </option>
              ))}
            </select>
            <p className={hintClass}>Retired tools are hidden from everyone but can be restored.</p>
            <FieldError id="status-error" message={errors.status} />
          </div>
          <div>
            <span className={labelClass}>Where it works</span>
            <label className="mt-2.5 flex cursor-pointer items-start gap-2.5 text-sm text-vmts-text">
              <input
                type="checkbox"
                checked={networkOnly}
                onChange={(e) => setNetworkOnly(e.target.checked)}
                className="mt-0.5 size-4 cursor-pointer accent-vmts-accent"
              />
              <span>
                Only on the company network or VPN
                <span className="block text-xs text-vmts-text-muted">Shows a &ldquo;Network or VPN&rdquo; label on the tile.</span>
              </span>
            </label>
          </div>
        </div>

        <fieldset>
          <legend className={labelClass}>Who can see it</legend>
          <div className="mt-1.5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-vmts-text">
            <label className="flex cursor-pointer items-center gap-2">
              <input type="radio" name="audience" checked={!limited} onChange={() => setLimited(false)} className="size-4 cursor-pointer accent-vmts-accent" />
              Everyone
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input type="radio" name="audience" checked={limited} onChange={() => setLimited(true)} className="size-4 cursor-pointer accent-vmts-accent" />
              Only certain departments
            </label>
          </div>

          {limited && (
            <div className="mt-3 rounded-lg border border-vmts-border bg-vmts-background/50 p-3" aria-describedby={described("departments", true)}>
              <h3 className={pickerHeading}>Groups</h3>
              {groups.length > 0 ? (
                <ul className="mt-1 grid gap-1 xs:grid-cols-2 sm:grid-cols-3">
                  {groups.map((name) => (
                    <PickerOption key={name} label={name} checked={isChosen(name)} onChange={() => toggleDepartment(name)} />
                  ))}
                </ul>
              ) : (
                <p className="px-2 py-1.5 text-sm text-vmts-text-muted">
                  No groups yet. Set them up on the{" "}
                  <Link href="/admin/departments" className="font-medium text-vmts-accent hover:underline">
                    Departments
                  </Link>{" "}
                  page.
                </p>
              )}

              <h3 className={`${pickerHeading} mt-3 border-t border-vmts-border pt-3`}>Single departments</h3>
              {departmentOptions.length > 0 ? (
                <ul className="mt-1 grid max-h-48 gap-1 overflow-y-auto sm:grid-cols-2">
                  {departmentOptions.map((dept) => (
                    <PickerOption key={dept} label={dept} checked={isChosen(dept)} onChange={() => toggleDepartment(dept)} />
                  ))}
                </ul>
              ) : (
                <p className="px-2 py-1.5 text-sm text-vmts-text-muted">No departments yet. They appear once people sign in.</p>
              )}
              <div className="mt-2 flex gap-2 border-t border-vmts-border pt-3">
                <label htmlFor="extra-department" className="sr-only">
                  Add a department that isn&rsquo;t listed
                </label>
                <input
                  id="extra-department"
                  value={extraDepartment}
                  onChange={(e) => setExtraDepartment(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addExtraDepartment();
                    }
                  }}
                  placeholder="Add a department that isn’t listed"
                  maxLength={100}
                  className={`${inputClass} mt-0 h-9 flex-1`}
                />
                <button type="button" onClick={addExtraDepartment} className={buttonClass("secondary", "sm", "h-9")}>
                  <PlusIcon size={14} aria-hidden />
                  Add
                </button>
              </div>
              <p id="departments-hint" className={`${hintClass} px-0.5`}>
                A group covers every department in it. A single department must match Microsoft 365 exactly
                (capitals don&rsquo;t matter). Admins always see every tool.
              </p>
            </div>
          )}
          <FieldError id="departments-error" message={errors.departments} />
        </fieldset>
      </form>
    </Dialog>
  );
}
