"use client";
import type { ReactNode } from "react";

/** A GET form whose selects apply immediately; still works as a plain form without JS. */
export function AutoSubmitForm({ children, className, action }: { children: ReactNode; className?: string; action: string }) {
  return (
    <form
      action={action}
      className={className}
      role="search"
      onChange={(e) => {
        if ((e.target as HTMLElement).tagName === "SELECT") e.currentTarget.requestSubmit();
      }}
    >
      {children}
    </form>
  );
}
