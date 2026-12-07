'use client'

import { useCallback, useEffect, useState, useTransition } from "react";
import {
  createCourseVisibilityRuleAction,
  deleteCourseVisibilityRuleAction,
  getCourseVisibilityRulesAction,
  setCourseVisibilityRuleActiveAction,
  type CourseVisibilityRuleRecord,
} from "../../actions";

interface VisibilityManagerProps {
  courseId: string;
  departments: string[];
  jobTitles: string[];
}

type TargetType = CourseVisibilityRuleRecord["target_type"];

export default function VisibilityManager({ courseId, departments, jobTitles }: VisibilityManagerProps) {
  const [rules, setRules] = useState<CourseVisibilityRuleRecord[]>([]);
  const [targetType, setTargetType] = useState<TargetType>("user");
  const [targetValue, setTargetValue] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const loadRules = useCallback(() => {
    startTransition(async () => {
      const result = await getCourseVisibilityRulesAction(courseId);
      if (result.success) setRules(result.data || []);
      else setMessage(result.error || "Unable to load visibility rules.");
    });
  }, [courseId]);

  useEffect(() => {
    loadRules();
  }, [loadRules]);

  const submitRule = () => {
    startTransition(async () => {
      const result = await createCourseVisibilityRuleAction(courseId, targetType, targetValue);
      if (!result.success) {
        setMessage(result.error || "Unable to add visibility rule.");
        return;
      }
      setTargetValue("");
      setMessage("Visibility rule added.");
      loadRules();
    });
  };

  const updateRule = (rule: CourseVisibilityRuleRecord, active: boolean) => {
    startTransition(async () => {
      const result = await setCourseVisibilityRuleActiveAction(rule.id, active);
      if (!result.success) setMessage(result.error || "Unable to update visibility rule.");
      else loadRules();
    });
  };

  const removeRule = (ruleId: string) => {
    if (!window.confirm("Remove this visibility rule?")) return;
    startTransition(async () => {
      const result = await deleteCourseVisibilityRuleAction(ruleId);
      if (!result.success) setMessage(result.error || "Unable to remove visibility rule.");
      else loadRules();
    });
  };

  const options = targetType === "department" ? departments : jobTitles;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 shadow-sm">
        <p className="text-xs font-black uppercase tracking-widest text-amber-800">Visibility Restrictions (Allowlist)</p>
        <p className="mt-1 text-xs text-amber-700 font-medium leading-relaxed">
          If <strong>any</strong> visibility rule is added below, this course will become <strong>hidden</strong> from everyone except those who match the rules. 
          If there are no rules, the course is visible to everyone (depending on its publish status).
        </p>
      </div>

      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h2 className="text-sm font-black uppercase tracking-wider text-[#00385a]">Add Visibility Rule</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-[200px_1fr_auto] md:items-end">
          <label className="space-y-1.5">
            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Target Type</span>
            <select
              value={targetType}
              onChange={(event) => { setTargetType(event.target.value as TargetType); setTargetValue(""); }}
              className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3 text-xs font-medium text-zinc-800 focus:border-[#009de0] focus:bg-white focus:outline-none transition-all cursor-pointer"
            >
              <option value="user">Specific User (Email)</option>
              <option value="department">Department</option>
              <option value="job_title">Job Title</option>
            </select>
          </label>
          <label className="space-y-1.5">
            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">
              {targetType === "department" ? "Department" : targetType === "job_title" ? "Job Title" : "User Email"}
            </span>
            {targetType === "user" ? (
              <input
                type="email"
                placeholder="e.g. jdoe@example.com"
                value={targetValue}
                onChange={(event) => setTargetValue(event.target.value)}
                className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3 text-xs font-medium text-zinc-800 focus:border-[#009de0] focus:bg-white focus:outline-none transition-all cursor-text"
              />
            ) : (
              <select
                value={targetValue}
                onChange={(event) => setTargetValue(event.target.value)}
                className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3 text-xs font-medium text-zinc-800 focus:border-[#009de0] focus:bg-white focus:outline-none transition-all cursor-pointer"
              >
                <option value="">Choose a value...</option>
                {options.map((option) => <option key={option} value={option}>{option}</option>)}
              </select>
            )}
          </label>
          <button
            type="button"
            onClick={submitRule}
            disabled={isPending || !targetValue}
            className="h-10 rounded-xl bg-[#00385a] hover:bg-[#00263e] px-6 text-xs font-black uppercase tracking-wider text-white transition-all shadow-sm disabled:cursor-not-allowed disabled:bg-zinc-300 cursor-pointer"
          >
            Add Rule
          </button>
        </div>
        {message && <p className="mt-3 text-xs font-bold text-[#009de0]">{message}</p>}
      </div>

      <div className="rounded-2xl border border-zinc-200 bg-white shadow-sm overflow-hidden">
        <div className="border-b border-zinc-100 px-6 py-4">
          <h2 className="text-sm font-black uppercase tracking-wider text-[#00385a]">Current Allowlist Rules</h2>
        </div>
        {rules.length === 0 ? (
          <p className="px-6 py-10 text-xs font-bold uppercase tracking-wider text-zinc-400 text-center">
            No active or inactive visibility rules. This course is visible to everyone.
          </p>
        ) : (
          <div className="divide-y divide-zinc-100">
            {rules.map((rule) => (
              <div key={rule.id} className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between hover:bg-zinc-50/50 transition-colors">
                <div>
                  <p className="text-xs font-black uppercase tracking-wider text-[#00385a]">
                    {rule.target_type === "user" ? "Specific User" : rule.target_type === "department" ? "Department" : "Job Title"}
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-600 font-medium">{rule.target_value}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                    rule.active ? "bg-emerald-50 text-emerald-700 border border-emerald-100" : "bg-zinc-100 text-zinc-500 border border-zinc-200"
                  }`}>
                    {rule.active ? "Active" : "Inactive"}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateRule(rule, !rule.active)}
                    disabled={isPending}
                    className="h-8 px-3 rounded-lg border border-zinc-200 hover:bg-zinc-50 text-[10px] font-bold uppercase tracking-wider text-zinc-700 transition-all cursor-pointer"
                  >
                    {rule.active ? "Deactivate" : "Reactivate"}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeRule(rule.id)}
                    disabled={isPending}
                    className="h-8 px-3 rounded-lg border border-rose-200 hover:bg-rose-50 text-[10px] font-bold uppercase tracking-wider text-rose-700 transition-all cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
