"use client";
import { Menu } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import type { NavGroup } from "@/lib/nav";
import { SidebarNav } from "./sidebar";

export function MobileNav({ groups, header, label }: { groups: NavGroup[]; header: ReactNode; label: string }) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button type="button" className="grid size-10 place-items-center rounded-lg hover:bg-muted lg:hidden" aria-label={label}>
          <Menu className="size-5" />
        </button>
      </SheetTrigger>
      <SheetContent side="left" className="w-72 overflow-y-auto bg-sidebar p-4">
        <SheetTitle className="sr-only">{label}</SheetTitle>
        <div className="mb-6">{header}</div>
        <SidebarNav groups={groups} onNavigate={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  );
}
