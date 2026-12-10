'use client'

import { useCallback, useEffect, useState } from "react";
import { CheckCircleIcon, WarningCircleIcon, XIcon } from "@phosphor-icons/react";

export type ToastMessage = { type: "success" | "error"; text: string };

/** Small notice in the bottom corner. Successes fade after a few seconds; errors stay until closed. */
export function useToast() {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const show = useCallback((message: ToastMessage) => setToast(message), []);
  const dismiss = useCallback(() => setToast(null), []);
  return { toast, show, dismiss };
}

export function Toast({ toast, onDismiss }: { toast: ToastMessage | null; onDismiss: () => void }) {
  useEffect(() => {
    if (toast?.type !== "success") return;
    const timer = window.setTimeout(onDismiss, 4000);
    return () => window.clearTimeout(timer);
  }, [toast, onDismiss]);

  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex justify-center sm:inset-x-auto sm:right-6 sm:justify-end">
      {toast && (
        <div
          role={toast.type === "error" ? "alert" : "status"}
          className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border border-vmts-border bg-white p-4 text-sm shadow-pop"
        >
          {toast.type === "success" ? (
            <CheckCircleIcon size={20} weight="fill" aria-hidden className="shrink-0 text-emerald-500" />
          ) : (
            <WarningCircleIcon size={20} weight="fill" aria-hidden className="shrink-0 text-red-500" />
          )}
          <p className="flex-1 text-vmts-text">{toast.text}</p>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss"
            className="-m-1 flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-vmts-text-muted hover:bg-vmts-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vmts-accent"
          >
            <XIcon size={14} aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}
