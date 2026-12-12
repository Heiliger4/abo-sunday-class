import {
  Baby,
  BookOpen,
  Church,
  Flame,
  HandHeart,
  Heart,
  Languages,
  Music,
  ScrollText,
  Sparkles,
  Users,
  type LucideIcon,
} from "lucide-react";

export const PROGRAM_ICONS: Record<string, LucideIcon> = {
  book: BookOpen,
  church: Church,
  music: Music,
  languages: Languages,
  users: Users,
  heart: Heart,
  baby: Baby,
  sparkles: Sparkles,
  scroll: ScrollText,
  service: HandHeart,
  flame: Flame,
};

export function ProgramIcon({ name, className }: { name: string; className?: string }) {
  const Icon = PROGRAM_ICONS[name] ?? BookOpen;
  return <Icon className={className} />;
}
