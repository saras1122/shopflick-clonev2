"use client";

import { X } from "lucide-react";
import { useRef, type ReactNode } from "react";
import { useModal } from "@/lib/use-modal";

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  side?: "left" | "right";
  /** Tailwind width class; the default suits a menu. */
  width?: string;
  children: ReactNode;
};

/** A modal side panel: traps focus, closes on Esc or the backdrop, and returns focus to its opener. */
export function Drawer({ open, onClose, title, side = "left", width = "w-80", children }: Props) {
  if (!open) return null;
  return (
    <DrawerPanel onClose={onClose} title={title} side={side} width={width}>
      {children}
    </DrawerPanel>
  );
}

function DrawerPanel({ onClose, title, side, width, children }: Omit<Props, "open">) {
  const panel = useRef<HTMLDivElement>(null);
  useModal(panel, true, onClose);
  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/50" aria-hidden="true" onClick={onClose} />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`absolute top-0 flex h-full ${width} max-w-[85vw] flex-col overflow-y-auto bg-white text-ink shadow-xl ${
          side === "right" ? "right-0" : "left-0"
        }`}
      >
        <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
          <h2 className="font-display text-lg font-bold">{title}</h2>
          <button type="button" onClick={onClose} aria-label={`Close ${title.toLowerCase()}`} className="rounded-full p-2 hover:bg-gray-100">
            <X aria-hidden="true" size={20} />
          </button>
        </div>
        <div className="flex-1 p-4">{children}</div>
      </div>
    </div>
  );
}
