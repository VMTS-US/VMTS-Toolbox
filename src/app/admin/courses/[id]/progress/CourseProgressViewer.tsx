'use client'

import React, { useState } from "react";
import Link from "next/link";
import { LearnerProgressRecord } from "../../actions";

interface CourseProgressViewerProps {
  initialRecords: LearnerProgressRecord[];
  courseTitle: string;
}

export default function CourseProgressViewer({
  initialRecords,
  courseTitle,
}: CourseProgressViewerProps) {
  const [filter, setFilter] = useState<"All" | "In Progress" | "Completed">("All");
  const [searchTerm, setSearchTerm] = useState("");

  const totalStarted = initialRecords.length;
  const inProgressCount = initialRecords.filter((r) => r.status === "In Progress").length;
  const completedCount = initialRecords.filter((r) => r.status === "Completed").length;

  const completionRate = totalStarted > 0
    ? Math.round((completedCount / totalStarted) * 100)
    : null;

  const filteredRecords = initialRecords.filter((r) => {
    const matchesFilter =
      filter === "All" ? true :
      filter === "In Progress" ? r.status === "In Progress" :
      filter === "Completed" ? r.status === "Completed" : true;

    const term = searchTerm.toLowerCase().trim();
    const matchesSearch = !term ||
      r.employeeName.toLowerCase().includes(term) ||
      r.employeeEmail.toLowerCase().includes(term) ||
      (r.department && r.department.toLowerCase().includes(term)) ||
      (r.jobTitle && r.jobTitle.toLowerCase().includes(term));

    return matchesFilter && matchesSearch;
  });

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase();
  };

  const formatDate = (isoStr?: string | null) => {
    if (!isoStr) return "N/A";
    const date = new Date(isoStr);
    return new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Phoenix",
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(date);
  };

  return (
    <div className="space-y-6">
      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-zinc-200 rounded-xl p-5 shadow-sm">
          <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Total Learners Started</p>
          <p className="text-2xl font-black text-[#00385a] mt-1">{totalStarted}</p>
        </div>

        <div className="bg-white border border-zinc-200 rounded-xl p-5 shadow-sm">
          <p className="text-[10px] font-black uppercase tracking-widest text-[#009de0]">In Progress</p>
          <p className="text-2xl font-black text-[#00385a] mt-1">{inProgressCount}</p>
        </div>

        <div className="bg-white border border-zinc-200 rounded-xl p-5 shadow-sm">
          <p className="text-[10px] font-black uppercase tracking-widest text-emerald-600">Completed</p>
          <p className="text-2xl font-black text-[#00385a] mt-1">{completedCount}</p>
        </div>

        <div className="bg-white border border-zinc-200 rounded-xl p-5 shadow-sm">
          <p className="text-[10px] font-black uppercase tracking-widest text-[#009de0]">Completion Rate</p>
          <p className="text-2xl font-black text-[#00385a] mt-1">
            {completionRate !== null ? `${completionRate}%` : <span className="text-sm font-medium text-zinc-400">No data yet</span>}
          </p>
        </div>
      </div>

      {/* Filter Tabs & Table Container */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-100 pb-4">
          <h3 className="text-sm font-black text-[#00385a] uppercase tracking-wider">
            Learner Roster ({filteredRecords.length})
          </h3>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {/* Search Input */}
            <div className="relative flex-1 sm:w-64">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400">
                <circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />
              </svg>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by name, email, or dept..."
                className="w-full h-8 pl-9 pr-3 rounded-lg border border-zinc-200 bg-zinc-50 text-[11px] text-zinc-800 placeholder-zinc-400 focus:outline-none focus:border-[#009de0] focus:bg-white transition-all"
              />
            </div>

            {/* Filter Pills */}
            <div className="flex items-center gap-1.5 shrink-0">
              {(["All", "In Progress", "Completed"] as const).map((f) => {
                const count = f === "All" ? totalStarted : f === "In Progress" ? inProgressCount : completedCount;
                return (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`h-8 px-3 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                      filter === f
                        ? "bg-[#00385a] text-white shadow-xs"
                        : "bg-zinc-50 border border-zinc-200 text-zinc-500 hover:text-zinc-800 hover:border-zinc-300"
                    }`}
                  >
                    {f} ({count})
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Roster Table */}
        {filteredRecords.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200">
                  <th className="py-3 text-[10px] font-black uppercase tracking-widest text-zinc-400">Employee</th>
                  <th className="py-3 text-[10px] font-black uppercase tracking-widest text-zinc-400">Dept / Title</th>
                  <th className="py-3 text-[10px] font-black uppercase tracking-widest text-zinc-400">Status &amp; Progress</th>
                  <th className="py-3 text-[10px] font-black uppercase tracking-widest text-zinc-400">Started Date</th>
                  <th className="py-3 text-[10px] font-black uppercase tracking-widest text-zinc-400 text-right">
                    {filter === "Completed" ? "Completion Date" : "Last Activity Date"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filteredRecords.map((r) => (
                  <tr key={r.id} className="hover:bg-zinc-50/50 transition-colors">
                    {/* Employee Profile */}
                    <td className="py-4 flex items-center gap-3">
                      <div className="h-9 w-9 rounded-full bg-[#009de0]/10 border border-[#009de0]/20 text-[#009de0] flex items-center justify-center font-black text-xs shrink-0">
                        {getInitials(r.employeeName)}
                      </div>
                      <div>
                        <Link
                          href={`/admin/users/${r.userId}`}
                          className="text-xs font-black text-[#00385a] uppercase tracking-wider hover:text-[#009de0] transition-colors"
                        >
                          {r.employeeName}
                        </Link>
                        <p className="text-[10px] text-zinc-400 font-medium">{r.employeeEmail}</p>
                      </div>
                    </td>

                    {/* Department & Job Title */}
                    <td className="py-4">
                      <p className="text-xs font-bold text-zinc-700">{r.department || "General"}</p>
                      <p className="text-[10px] text-zinc-400 font-medium">{r.jobTitle || "Staff"}</p>
                    </td>

                    {/* Combined Status & Progress Badge */}
                    <td className="py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                        r.status === "Completed" ? "bg-emerald-50 text-emerald-700 border border-emerald-100" :
                        r.status === "Failed" ? "bg-rose-50 text-rose-700 border border-rose-100" :
                        "bg-[#009de0]/10 text-[#009de0] border border-[#009de0]/20"
                      }`}>
                        {r.status === "In Progress" && r.score !== null && r.score !== undefined
                          ? `In Progress • ${r.score}%`
                          : r.status}
                      </span>
                    </td>

                    {/* Started Date */}
                    <td className="py-4 text-xs text-zinc-500 font-medium">
                      {formatDate(r.startedAt)}
                    </td>

                    {/* Last Activity / Completion Date */}
                    <td className="py-4 text-xs text-zinc-500 font-medium text-right">
                      {formatDate(r.updatedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-12 text-center bg-zinc-50 rounded-xl border border-zinc-200">
            <p className="text-zinc-500 font-bold uppercase tracking-wide">
              {totalStarted === 0
                ? `No employees have started "${courseTitle}" yet.`
                : `No employees match the "${filter}" status filter.`}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
