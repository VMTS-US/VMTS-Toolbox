'use client'

import { useRouter } from "next/navigation";
import { Toast, useToast } from "@/components/ui/Toast";
import type { ProfileRecord } from "../actions";
import UserActions from "../UserActions";

export default function UserDetailActions({ profile, name, isSelf }: { profile: ProfileRecord; name: string; isSelf: boolean }) {
  const router = useRouter();
  const { toast, show, dismiss } = useToast();
  return (
    <>
      <UserActions variant="buttons" profile={profile} name={name} isSelf={isSelf} onChange={() => router.refresh()} onMessage={show} />
      <Toast toast={toast} onDismiss={dismiss} />
    </>
  );
}
