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
      className={`vmts-dialog m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] rounded-2xl border border-vmts-border bg-white p-0 text-vmts-text shadow-pop open:flex open:flex-col ${size === "lg" ? "max-w-2xl" : "max-w-md"}`}
    >
      <div className="flex shrink-0 items-start justify-between gap-4 px-6 pt-6">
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
          className="-mr-2 -mt-1 flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-vmts-text-muted hover:bg-vmts-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vmts-accent"
        >
          <XIcon size={18} aria-hidden />
        </button>
      </div>
      {children && <div className="min-h-0 overflow-y-auto px-6 pb-1 pt-5">{children}</div>}
      {footer && <div className="mt-6 flex shrink-0 flex-col-reverse gap-2 border-t border-vmts-border bg-vmts-background/50 px-6 py-4 sm:flex-row sm:justify-end">{footer}</div>}
    </dialog>
  );
}
