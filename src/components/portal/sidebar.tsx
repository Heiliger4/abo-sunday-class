"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Award,
  ArrowUpCircle,
  CalendarDays,
  HandHeart,
  Images,
  Music,
  ScrollText,
  BarChart3,
  BookOpen,
  CalendarCheck,
  ClipboardList,
  FileQuestion,
  Globe,
  LayoutDashboard,
  Layers,
  Library,
  Megaphone,
  NotebookPen,
  ListOrdered,
  Tags,
  Scale,
  ShieldCheck,
  User,
  UserPlus,
  Users,
  Video,
  type LucideIcon,
} from "lucide-react";
import type { NavGroup } from "@/lib/nav";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  dashboard: LayoutDashboard,
  users: Users,
  layers: Layers,
  book: BookOpen,
  library: Library,
  enroll: UserPlus,
  scale: Scale,
  video: Video,
  globe: Globe,
  megaphone: Megaphone,
  chart: BarChart3,
  shield: ShieldCheck,
  user: User,
  attendance: CalendarCheck,
  assignment: ClipboardList,
  quiz: FileQuestion,
  award: Award,
  pen: NotebookPen,
  program: ListOrdered,
  tags: Tags,
  calendar: CalendarDays,
  music: Music,
  abinet: ScrollText,
  service: HandHeart,
  heart: Images,
  promotion: ArrowUpCircle,
};

export function SidebarNav({ groups, onNavigate }: { groups: NavGroup[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="space-y-6">
      {groups.map((g, gi) => (
        <div key={gi}>
          {g.label ? (
            <p className="mb-2 px-3 text-[11px] font-semibold tracking-[0.18em] text-sidebar-foreground/50 uppercase">
              {g.label}
            </p>
          ) : null}
          <ul className="space-y-0.5">
            {g.items.map((it) => {
              const Icon = ICONS[it.icon] ?? LayoutDashboard;
              const active = it.exact ? pathname === it.href : pathname === it.href || pathname.startsWith(`${it.href}/`);
              return (
                <li key={it.href}>
                  <Link
                    href={it.href}
                    onClick={onNavigate}
                    className={cn(
                      "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200",
                      active
                        ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-md shadow-sidebar-primary/25"
                        : "text-sidebar-foreground/75 hover:translate-x-0.5 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                    )}
                  >
                    <Icon className={cn("size-[18px] shrink-0", active ? "text-gold dark:text-sidebar-primary-foreground" : "")} />
                    <span className="truncate">{it.label}</span>
                    {active ? <span className="absolute top-1/2 -left-3 h-6 w-1 -translate-y-1/2 rounded-r-full bg-gold" /> : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
