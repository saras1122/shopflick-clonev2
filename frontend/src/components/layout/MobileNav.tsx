"use client";

import { Menu } from "lucide-react";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Drawer } from "@/components/ui/Drawer";
import { WishlistLink } from "@/components/wishlist/WishlistLink";
import { MainNav } from "./MainNav";

/** Below 768 px the header links live in a drawer (F3-AC4). It closes on Esc, link click or route change. */
export function MobileNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [openedOn, setOpenedOn] = useState(pathname);

  if (pathname !== openedOn) {
    setOpenedOn(pathname);
    setOpen(false);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open menu"
        aria-expanded={open}
        className="rounded p-2 text-white hover:text-brand md:hidden"
      >
        <Menu aria-hidden="true" size={24} />
      </button>
      <Drawer open={open} onClose={() => setOpen(false)} title="Menu">
        <MainNav vertical onNavigate={() => setOpen(false)} />
        <WishlistLink variant="drawer" onNavigate={() => setOpen(false)} />
      </Drawer>
    </>
  );
}
