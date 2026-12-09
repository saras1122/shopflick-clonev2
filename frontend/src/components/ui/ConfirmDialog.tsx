"use client";

import { useId, useRef } from "react";
import { useModal } from "@/lib/use-modal";

type Props = {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  pending?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

/** A yes/no question (UI_DESIGN §6): focus is trapped, Esc or the backdrop answers "no". */
export function ConfirmDialog(props: Props) {
  if (!props.open) return null;
  return <ConfirmPanel {...props} />;
}

function ConfirmPanel({ title, message, confirmLabel, cancelLabel, pending = false, onConfirm, onCancel }: Props) {
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const messageId = useId();
  useModal(panel, true, onCancel);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" aria-hidden="true" onClick={onCancel} />
      <div
        ref={panel}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={messageId}
        className="relative w-full max-w-sm rounded-[var(--radius-card)] bg-white p-5 text-ink shadow-xl"
      >
        <h2 id={titleId} className="font-display text-xl font-bold">
          {title}
        </h2>
        <p id={messageId} className="mt-2 text-muted">
          {message}
        </p>
        <div className="mt-5 flex justify-end gap-3">
          <button type="button" onClick={onCancel} className="rounded-full border border-gray-300 px-4 py-2 font-semibold hover:bg-gray-100">
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={pending}
            className="rounded-full bg-danger px-4 py-2 font-semibold text-white disabled:opacity-60"
          >
            {pending ? "Please wait…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
