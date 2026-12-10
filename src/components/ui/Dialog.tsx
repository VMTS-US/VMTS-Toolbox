'use client'

import { useEffect, useRef } from "react";
import { XIcon } from "@phosphor-icons/react";

// Modal built on the native <dialog>: the browser handles focus trapping, Escape to close,
// and returning focus to whatever opened it.
export default function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  /** md for short confirmations and forms, lg for bigger forms. */
  size?: "md" | "lg";
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault(); // let the parent decide (keeps React state in sync)
        onClose();
      }}
      onClick={(event) => {
        if (event.target === ref.current) onClose(); // click on the backdrop
      }}
      aria-labelledby="dialog-title"
      // Phones: a sheet pinned to the bottom edge, full width. Larger screens: a centered card.
      className={`vmts-dialog mx-0 mb-0 mt-auto max-h-[calc(100dvh-1rem)] w-full max-w-none rounded-t-2xl border border-vmts-border bg-white p-0 text-vmts-text shadow-pop open:flex open:flex-col sm:m-auto sm:max-h-[calc(100dvh-2rem)] sm:w-[calc(100%-2rem)] sm:rounded-2xl ${size === "lg" ? "sm:max-w-2xl" : "sm:max-w-md"}`}
    >
      {/* Grab handle so the sheet reads as one on phones */}
      <span aria-hidden className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-vmts-border sm:hidden" />
      <div className="flex shrink-0 items-start justify-between gap-4 px-5 pt-4 sm:px-6 sm:pt-6">
        <div>
          <h2 id="dialog-title" className="text-lg font-bold text-vmts-primary">
            {title}
          </h2>
          {description && <div className="mt-1 text-sm text-vmts-text-muted">{description}</div>}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="-mr-2 -mt-1 flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-vmts-text-muted hover:bg-vmts-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vmts-accent"
        >
          <XIcon size={18} aria-hidden />
        </button>
      </div>
      {children && <div className="min-h-0 overflow-y-auto overscroll-contain px-5 pb-1 pt-5 sm:px-6">{children}</div>}
      {footer && <div className="mt-6 flex shrink-0 flex-col-reverse gap-2 border-t border-vmts-border bg-vmts-background/50 px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:flex-row sm:justify-end sm:rounded-b-2xl sm:px-6 sm:pb-4 [&>*]:w-full sm:[&>*]:w-auto">{footer}</div>}
    </dialog>
  );
}
