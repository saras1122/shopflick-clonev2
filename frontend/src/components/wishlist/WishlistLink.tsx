"use client";

import { Heart } from "lucide-react";
import Link from "next/link";
import { useSession } from "@/lib/queries";

/** The header's "Wishlist" heart link and its row in the mobile drawer (F13-AC12). Signed-in users only. */
export function WishlistLink({ variant = "header", onNavigate }: { variant?: "header" | "drawer"; onNavigate?: () => void }) {
  const session = useSession();
  if (!session.data) return null;
  if (variant === "drawer") {
    return (
      <Link
        href="/wishlist"
        onClick={onNavigate}
        className="mt-1 flex items-center gap-2 rounded px-3 py-3 font-semibold tracking-[2px] hover:bg-gray-100"
      >
        <Heart aria-hidden="true" size={18} />
        WISHLIST
      </Link>
    );
  }
  return (
    <Link href="/wishlist" className="hidden rounded p-2 hover:text-brand md:inline-flex">
      <Heart aria-hidden="true" size={22} />
      <span className="sr-only">Wishlist</span>
    </Link>
  );
}
