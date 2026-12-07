'use client'

import React, { useState, useTransition, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ProfileRecord,
  TraineeProgressRecord,
  inviteEmployeeAction,
  resendInviteAction,
  toggleAccountStatusAction,
  updateUserRoleAction,
  getTraineeProgress,
} from "./actions";

interface TraineesManagerProps {
  initialProfiles: ProfileRecord[];
}

export default function TraineesManager({
  initialProfiles,
}: TraineesManagerProps) {
  const router = useRouter();
  const [profiles, setProfiles] = useState<ProfileRecord[]>(initialProfiles);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDept, setSelectedDept] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [selectedRole, setSelectedRole] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [isPending, startTransition] = useTransition();
  const [actionMsg, setActionMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [activeProfileId, setActiveProfileId] = useState<string | null>(null);

  // Invite modal state
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteName, setInviteName] = useState("");

  // Progress modal state
  const [progressModalProfile, setProgressModalProfile] = useState<ProfileRecord | null>(null);
  const [progressData, setProgressData] = useState<TraineeProgressRecord[]>([]);
  const [progressLoading, setProgressLoading] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setProfiles(initialProfiles);
  }, [initialProfiles]);

  // Reset to first page when search or filters change
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCurrentPage(1);
  }, [searchTerm, selectedDept, selectedStatus, selectedRole, itemsPerPage]);

  const filteredProfiles = profiles.filter((p) => {
    const nameStr = p.full_name || `${p.first_name || ""} ${p.last_name || ""}`;
    const matchesSearch =
      nameStr.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDept = selectedDept === "all" || p.department === selectedDept;
    const matchesStatus =
      selectedStatus === "all" ||
      (selectedStatus === "Active" && p.account_status === "Active") ||
      (selectedStatus === "Invited" && p.account_status === "Invited") ||
      (selectedStatus === "Disabled" && (p.account_status === "Disabled" || p.employment_status === "Archived"));
    const matchesRole = selectedRole === "all" || p.role === selectedRole;

    return matchesSearch && matchesDept && matchesStatus && matchesRole;
  });

  const totalPages = Math.ceil(filteredProfiles.length / itemsPerPage) || 1;
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (safeCurrentPage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, filteredProfiles.length);
  const paginatedProfiles = filteredProfiles.slice(startIndex, endIndex);

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const handleInvite = () => {
    if (!inviteEmail.trim()) return;
    setActionMsg(null);
    startTransition(async () => {
      const res = await inviteEmployeeAction(inviteEmail, inviteName || undefined);
      if (res.success) {
        setShowInviteModal(false);
        setInviteEmail("");
        setInviteName("");
        setActionMsg({ type: 'success', text: res.message || 'Invitation created successfully!' });
        router.refresh();
      } else {
        setActionMsg({ type: 'error', text: res.error || 'Failed to invite employee' });
      }
    });
  };

  const handleResendInvite = (profileId: string) => {
    setActionMsg(null);
    setActiveProfileId(profileId);
    startTransition(async () => {
      const res = await resendInviteAction(profileId);
      setActiveProfileId(null);
      if (res.success && res.message) {
        setActionMsg({ type: 'success', text: res.message });
      } else {
        setActionMsg({ type: 'error', text: res.error || 'Failed to resend invite' });
      }
    });
  };

  const handleStatusToggle = (profileId: string, newStatus: 'Active' | 'Disabled') => {
    setActionMsg(null);
    setActiveProfileId(profileId);
    startTransition(async () => {
      const res = await toggleAccountStatusAction(profileId, newStatus);
      setActiveProfileId(null);
      if (res.success && res.message) {
        setActionMsg({ type: 'success', text: res.message });
        setProfiles((prev) =>
          prev.map((p) => (p.id === profileId ? { ...p, account_status: newStatus } : p))
        );
      } else {
        setActionMsg({ type: 'error', text: res.error || 'Status update failed' });
      }
    });
  };

  const handleRoleToggle = (profileId: string, newRole: 'employee' | 'admin') => {
    setActionMsg(null);
    setActiveProfileId(profileId);
    startTransition(async () => {
      const res = await updateUserRoleAction(profileId, newRole);
      setActiveProfileId(null);
      if (res.success && res.message) {
        setActionMsg({ type: 'success', text: res.message });
        setProfiles((prev) =>
          prev.map((p) => (p.id === profileId ? { ...p, role: newRole } : p))
        );
      } else {
        setActionMsg({ type: 'error', text: res.error || 'Role update failed' });
      }
    });
  };

  const formatDate = (isoStr?: string | null) => {
    if (!isoStr) return "Never";

    const date = new Date(isoStr);
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Phoenix",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });

    return formatter.format(date);
  };

  const getStatusInfo = (p: ProfileRecord) => {
    if (p.account_status === "Disabled" || p.employment_status === "Archived") {
      return { label: "Disabled", className: "bg-rose-50 text-rose-700 border border-rose-100" };
    }
    if (p.account_status === "Invited") {
      return { label: "Invited", className: "bg-amber-50 text-amber-700 border border-amber-100" };
    }
    return { label: "Active", className: "bg-emerald-50 text-emerald-700 border border-emerald-100" };
  };

  const handleViewProgress = async (profile: ProfileRecord) => {
    setProgressModalProfile(profile);
    setProgressData([]);
    setProgressLoading(true);
    try {
      const data = await getTraineeProgress(profile.id);
      setProgressData(data);
    } catch {
      setProgressData([]);
    } finally {
      setProgressLoading(false);
    }
  };

  const getProgressStatusStyle = (status: string) => {
    switch (status) {
      case "Completed":
        return "bg-emerald-50 text-emerald-700 border border-emerald-100";
      case "In Progress":
        return "bg-[#009de0]/10 text-[#009de0] border border-[#009de0]/20";
      default:
        return "bg-zinc-100 text-zinc-500 border border-zinc-200";
    }
  };

  return (
    <div className="space-y-8">
      {/* Progress Modal */}
      {progressModalProfile && (
        <div className="fixed inset-0 z-[100] w-screen h-screen flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-zinc-200 w-full max-w-2xl overflow-hidden max-h-[85vh] flex flex-col">
            <div className="h-1.5 w-full bg-[#009de0]" />
            <div className="p-6 border-b border-zinc-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full flex items-center justify-center font-black text-xs bg-[#009de0]/10 border border-[#009de0]/20 text-[#009de0]">
                  {getInitials(progressModalProfile.full_name || progressModalProfile.email)}
                </div>
                <div>
                  <h3 className="text-sm font-black text-[#00385a] uppercase tracking-wider">
                    {progressModalProfile.full_name || progressModalProfile.email}
                  </h3>
                  <p className="text-[10px] text-zinc-400 font-medium">
                    {progressModalProfile.job_title || "Employee"} {progressModalProfile.department ? `• ${progressModalProfile.department}` : ""}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setProgressModalProfile(null)}
                className="h-8 w-8 flex items-center justify-center rounded-lg border border-zinc-200 text-zinc-400 hover:bg-zinc-50 hover:text-zinc-600 transition-all cursor-pointer"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1">
              {progressLoading ? (
                <div className="py-12 flex flex-col items-center justify-center gap-3">
                  <span className="h-6 w-6 rounded-full border-2 border-[#009de0]/30 border-t-[#009de0] animate-spin" />
                  <p className="text-xs text-zinc-400 font-bold uppercase tracking-wider">Loading progress...</p>
                </div>
              ) : progressData.length === 0 ? (
                <div className="py-12 text-center">
                  <p className="text-zinc-400 font-bold uppercase tracking-wide text-xs">No course activity yet</p>
                  <p className="text-[10px] text-zinc-300 mt-1">This trainee hasn&apos;t started any courses.</p>
                </div>
              ) : (
                <>
                  {/* Summary Stats */}
                  <div className="grid grid-cols-3 gap-3 mb-5">
                    <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-3 text-center">
                      <p className="text-lg font-black text-[#00385a]">{progressData.length}</p>
                      <p className="text-[9px] font-bold uppercase tracking-wider text-zinc-400">Courses</p>
                    </div>
                    <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3 text-center">
                      <p className="text-lg font-black text-emerald-700">{progressData.filter(d => d.status === "Completed").length}</p>
                      <p className="text-[9px] font-bold uppercase tracking-wider text-zinc-400">Completed</p>
                    </div>
                    <div className="bg-[#009de0]/5 border border-[#009de0]/10 rounded-xl p-3 text-center">
                      <p className="text-lg font-black text-[#009de0]">
                        {progressData.length > 0
                          ? `${Math.round((progressData.filter(d => d.status === "Completed").length / progressData.length) * 100)}%`
                          : "0%"}
                      </p>
                      <p className="text-[9px] font-bold uppercase tracking-wider text-zinc-400">Completion Rate</p>
                    </div>
                  </div>

                  {/* Course Progress Table */}
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-zinc-200">
                        <th className="py-2.5 text-[10px] font-black uppercase tracking-widest text-zinc-400">Course</th>
                        <th className="py-2.5 text-[10px] font-black uppercase tracking-widest text-zinc-400">Status &amp; Progress</th>
                        <th className="py-2.5 text-[10px] font-black uppercase tracking-widest text-zinc-400 text-right">Last Activity</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {progressData.map((d) => (
                        <tr key={d.course_id} className="hover:bg-zinc-50/30 transition-colors">
                          <td className="py-3 text-xs font-bold text-[#00385a] pr-4 max-w-[200px]">
                            {d.course_title}
                          </td>
                          <td className="py-3">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${getProgressStatusStyle(d.status)}`}>
                              {d.status === "In Progress" && d.score !== null && d.score !== undefined
                                ? `In Progress • ${d.score}%`
                                : d.status}
                            </span>
                          </td>
                          <td className="py-3 text-[11px] text-zinc-500 font-medium text-right">
                            {formatDate(d.updated_at)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </>
              )}
            </div>
          </div>
        </div>
      )}
      {/* Header & Invite Button */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-[#00385a] uppercase">Trainees Directory</h1>
          <p className="text-xs text-zinc-500 font-bold uppercase tracking-wider mt-1">
            Employees are auto-added on first Microsoft 365 sign-in, or invite them manually below
          </p>
        </div>

        <button
          onClick={() => setShowInviteModal(true)}
          className="h-10 px-5 bg-[#009de0] hover:bg-[#007bb5] text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center gap-2 shadow-sm shrink-0"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="8.5" cy="7" r="4" /><line x1="20" y1="8" x2="20" y2="14" /><line x1="23" y1="11" x2="17" y2="11" />
          </svg>
          Invite Employee
        </button>
      </div>

      {/* Invite Modal */}
      {showInviteModal && (
        <div className="fixed inset-0 z-[100] w-screen h-screen flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-zinc-200 w-full max-w-md overflow-hidden">
            <div className="h-1.5 w-full bg-[#009de0]" />
            <div className="p-6 space-y-5">
              <div>
                <h3 className="text-lg font-black text-[#00385a] uppercase tracking-wider">Invite Employee</h3>
                <p className="text-xs text-zinc-500 font-medium mt-1">
                  Enter their corporate email address. They&apos;ll receive an invitation to sign in with Microsoft 365.
                </p>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-[#00385a] mb-1.5">
                    Work Email Address *
                  </label>
                  <input
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="employee@vmts.com"
                    className="w-full h-10 px-3 rounded-xl border border-zinc-200 bg-zinc-50/50 text-sm text-zinc-800 placeholder-zinc-400 focus:border-[#009de0] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#009de0]/10 transition-all"
                    autoFocus
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-[#00385a] mb-1.5">
                    Full Name <span className="text-zinc-400 font-medium normal-case">(optional — auto-filled on first sign-in)</span>
                  </label>
                  <input
                    type="text"
                    value={inviteName}
                    onChange={(e) => setInviteName(e.target.value)}
                    placeholder="Jane Smith"
                    className="w-full h-10 px-3 rounded-xl border border-zinc-200 bg-zinc-50/50 text-sm text-zinc-800 placeholder-zinc-400 focus:border-[#009de0] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#009de0]/10 transition-all"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  onClick={() => { setShowInviteModal(false); setInviteEmail(""); setInviteName(""); }}
                  className="h-9 px-4 border border-zinc-200 text-zinc-600 text-xs font-bold uppercase tracking-wider rounded-lg cursor-pointer hover:bg-zinc-50 transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={handleInvite}
                  disabled={isPending || !inviteEmail.trim()}
                  className="h-9 px-5 bg-[#009de0] hover:bg-[#007bb5] disabled:bg-zinc-300 text-white text-xs font-black uppercase tracking-wider rounded-lg cursor-pointer transition-all flex items-center gap-2"
                >
                  {isPending ? (
                    <>
                      <span className="h-3 w-3 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                      Sending...
                    </>
                  ) : (
                    "Send Invitation"
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {actionMsg && (
        <div className={`p-4 rounded-xl border text-xs font-bold flex items-center justify-between ${
          actionMsg.type === 'success' ? "bg-emerald-50 text-emerald-800 border-emerald-200" : "bg-rose-50 text-rose-800 border-rose-200"
        }`}>
          <span>{actionMsg.text}</span>
          <button onClick={() => setActionMsg(null)} className="text-xs font-bold underline cursor-pointer ml-4">
            Dismiss
          </button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-zinc-200 rounded-2xl p-6 shadow-sm">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <input
            type="text"
            placeholder="Search trainees by name or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full h-10 px-4 rounded-xl border border-zinc-200 bg-zinc-50/50 text-xs font-medium text-zinc-800 placeholder-zinc-400 focus:border-[#009de0] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#009de0]/10 transition-all"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Department Select */}
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="h-9 px-3 rounded-lg border border-zinc-200 bg-zinc-50 text-[10px] font-black uppercase tracking-wider text-zinc-700 focus:outline-none cursor-pointer"
          >
            <option value="all">All Departments</option>
            {Array.from(new Set(profiles.map((p) => p.department).filter(Boolean))).map((dept) => (
              <option key={dept} value={dept as string}>
                {dept}
              </option>
            ))}
          </select>

          {/* Status Select */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="h-9 px-3 rounded-lg border border-zinc-200 bg-zinc-50 text-[10px] font-black uppercase tracking-wider text-zinc-700 focus:outline-none cursor-pointer"
          >
            <option value="all">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Invited">Invited</option>
            <option value="Disabled">Disabled</option>
          </select>

          {/* Role Select */}
          <select
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value)}
            className="h-9 px-3 rounded-lg border border-zinc-200 bg-zinc-50 text-[10px] font-black uppercase tracking-wider text-zinc-700 focus:outline-none cursor-pointer"
          >
            <option value="all">All Roles</option>
            <option value="employee">Employee</option>
            <option value="admin">Admin</option>
          </select>
        </div>
      </div>

      {/* Trainees List Table */}
      <div className="bg-white border border-zinc-200 rounded-2xl shadow-sm p-6">
        {filteredProfiles.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50/50">
                  <th className="py-3.5 px-6 text-[10px] font-black uppercase tracking-widest text-zinc-400">Employee</th>
                  <th className="py-3.5 px-4 text-[10px] font-black uppercase tracking-widest text-zinc-400">Job Title &amp; Dept</th>
                  <th className="py-3.5 px-4 text-[10px] font-black uppercase tracking-widest text-zinc-400">Role</th>
                  <th className="py-3.5 px-4 text-[10px] font-black uppercase tracking-widest text-zinc-400">Status</th>
                  <th className="py-3.5 px-4 text-[10px] font-black uppercase tracking-widest text-zinc-400">Last Sign-In</th>
                  <th className="py-3.5 px-6 text-[10px] font-black uppercase tracking-widest text-zinc-400 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {paginatedProfiles.map((p) => {
                  const displayName = p.full_name || [p.first_name, p.last_name].filter(Boolean).join(" ") || "Employee";
                  const isBusy = isPending && activeProfileId === p.id;
                  const statusInfo = getStatusInfo(p);
                  const isDisabled = p.account_status === "Disabled" || p.employment_status === "Archived";
                  const isInvited = p.account_status === "Invited";
                  return (
                    <tr key={p.id} className="transition-colors hover:bg-zinc-50/40">
                      {/* Employee Profile & Initials Avatar */}
                      <td className="py-3.5 px-6 align-middle">
                        <div className="flex items-center gap-3">
                          <div className={`h-9 w-9 rounded-full flex items-center justify-center font-black text-xs shrink-0 border ${
                            isInvited
                              ? "bg-amber-50 border-amber-200 text-amber-600"
                              : "bg-[#009de0]/10 border-[#009de0]/20 text-[#009de0]"
                          }`}>
                            {getInitials(displayName)}
                          </div>
                          <div className="min-w-0">
                            <Link
                              href={`/admin/users/${p.id}`}
                              className="text-xs font-black text-[#00385a] uppercase tracking-wider hover:text-[#009de0] transition-colors line-clamp-1"
                            >
                              {displayName}
                            </Link>
                            <p className="text-[10px] text-zinc-400 font-medium truncate">{p.email}</p>
                          </div>
                        </div>
                      </td>

                      {/* Job Title & Department */}
                      <td className="px-6 py-4 align-middle">
                        <p className="text-xs font-bold text-zinc-700">{p.job_title || "—"}</p>
                        <p className="text-[10px] text-zinc-400 font-medium">{p.department || "—"}</p>
                      </td>

                      {/* Role Toggle */}
                      <td className="px-6 py-4 align-middle">
                        <select
                          value={p.role || "employee"}
                          disabled={isBusy}
                          onChange={(e) => handleRoleToggle(p.id, e.target.value as 'employee' | 'admin')}
                          className="h-7 px-2 border border-zinc-200 rounded text-[10px] font-bold uppercase tracking-wider text-zinc-700 bg-zinc-50 cursor-pointer focus:outline-none"
                        >
                          <option value="employee">Employee</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>

                      {/* Status Badge */}
                      <td className="px-6 py-4 align-middle">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${statusInfo.className}`}>
                          {statusInfo.label}
                        </span>
                      </td>

                      {/* Last Sign-In Timestamp */}
                      <td className="px-6 py-4 align-middle text-xs text-zinc-500 font-medium">
                        {p.last_active_at ? (
                          formatDate(p.last_active_at)
                        ) : (
                          <span className="text-zinc-300 italic font-normal">Never</span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-4 align-middle text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            href={`/admin/users/${p.id}`}
                            className="h-8 px-3 border border-[#009de0]/30 hover:bg-[#009de0]/10 text-[#009de0] text-[10px] font-bold uppercase tracking-wider rounded-lg cursor-pointer transition-all inline-flex items-center gap-1.5"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>
                            </svg>
                            View Progress
                          </Link>

                          {isInvited && (
                            <button
                              onClick={() => handleResendInvite(p.id)}
                              disabled={isBusy}
                              className="h-8 px-3 border border-amber-200 hover:bg-amber-50 text-amber-700 text-[10px] font-bold uppercase tracking-wider rounded-lg cursor-pointer transition-all"
                            >
                              {isBusy ? (
                                <span className="h-3 w-3 rounded-full border-2 border-amber-400/30 border-t-amber-600 animate-spin inline-block" />
                              ) : (
                                "Resend Invite"
                              )}
                            </button>
                          )}

                          {!isDisabled && !isInvited && (
                            <button
                              onClick={() => handleStatusToggle(p.id, "Disabled")}
                              disabled={isBusy}
                              className="h-8 px-3 border border-rose-200 hover:bg-rose-50 text-rose-700 text-[10px] font-bold uppercase tracking-wider rounded-lg cursor-pointer transition-all"
                            >
                              Disable
                            </button>
                          )}

                          {isDisabled && (
                            <button
                              onClick={() => handleStatusToggle(p.id, "Active")}
                              disabled={isBusy}
                              className="h-8 px-3 border border-emerald-200 hover:bg-emerald-50 text-emerald-700 text-[10px] font-bold uppercase tracking-wider rounded-lg cursor-pointer transition-all"
                            >
                              Enable
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Pagination Controls Footer */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-zinc-100 mt-2">
              <div className="flex items-center gap-4 text-xs text-zinc-500">
                <span>
                  Showing <strong className="text-zinc-800 font-bold">{filteredProfiles.length > 0 ? startIndex + 1 : 0}</strong> to <strong className="text-zinc-800 font-bold">{endIndex}</strong> of <strong className="text-zinc-800 font-bold">{filteredProfiles.length}</strong> trainees
                </span>

                {/* Items per page selector */}
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Show:</span>
                  <select
                    value={itemsPerPage}
                    onChange={(e) => setItemsPerPage(Number(e.target.value))}
                    className="h-7 px-2 rounded border border-zinc-200 bg-zinc-50 text-xs font-bold text-zinc-700 focus:outline-none cursor-pointer"
                  >
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                  </select>
                </div>
              </div>

              {/* Page Number Buttons */}
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                  disabled={safeCurrentPage === 1}
                  className="h-8 px-3 rounded-lg border border-zinc-200 bg-white text-xs font-bold text-zinc-600 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-zinc-50 transition-all cursor-pointer"
                >
                  &larr; Prev
                </button>

                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
                  <button
                    key={pageNum}
                    onClick={() => setCurrentPage(pageNum)}
                    className={`h-8 w-8 rounded-lg text-xs font-black transition-all cursor-pointer ${
                      safeCurrentPage === pageNum
                        ? "bg-[#009de0] text-white shadow-sm"
                        : "bg-white border border-zinc-200 text-zinc-600 hover:bg-zinc-50"
                    }`}
                  >
                    {pageNum}
                  </button>
                ))}

                <button
                  onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                  disabled={safeCurrentPage === totalPages}
                  className="h-8 px-3 rounded-lg border border-zinc-200 bg-white text-xs font-bold text-zinc-600 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-zinc-50 transition-all cursor-pointer"
                >
                  Next &rarr;
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="py-12 text-center bg-zinc-50 rounded-xl border border-zinc-200">
            <p className="text-zinc-500 font-bold uppercase tracking-wide">No trainees found</p>
            <p className="text-xs text-zinc-400 mt-1">Employees appear here when they sign in with Microsoft 365, or when you invite them.</p>
          </div>
        )}
      </div>
    </div>
  );
}
