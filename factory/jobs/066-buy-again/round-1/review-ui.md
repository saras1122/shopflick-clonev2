VERDICT: PASS

1. [advisory] frontend/src/components/order/BuyAgainButton.tsx:14 - BUTTON hand-copies the dark button classes that PRIMARY_BUTTON in components/ui/surface.tsx:89 already defines (bg-ink, hover brand, disabled:opacity-60). It differs by being smaller (px-4 py-2 text-sm, min-h-11), which suits a card footer, but it lacks the hover lift and shadow-sm, so it looks slightly flatter than other primary buttons. Consider reusing PRIMARY_BUTTON with size overrides, or exporting a compact variant. Not blocking.
2. [advisory] frontend/src/components/order/BuyAgainButton.tsx:14 - disabled:cursor-wait is a one-off; fine.

Checked: tokens only (bg-ink, bg-brand, text-brand-ink, border-danger), no stray hex or font sizes; lucide RotateCcw icon from the existing set; 44 px targets; OrderCard footer wraps, button w-full under sm and inline at 1280 px, matching UI_DESIGN.md:113; order detail action row uses flex-wrap, so no overflow at 360 px; aria-busy and "Adding…" pending state; no new animation; no amounts rendered; UI_DESIGN.md updated.
