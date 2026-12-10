import { AppIcon } from "@/components/icons/AppIcon";
import { cn } from "@/lib/utils";
import type { DashboardNavIconId } from "@/types/dashboard-nav";
import type { LucideIcon } from "lucide-react";
import {
  Award,
  BadgeCheck,
  BarChart3,
  Briefcase,
  Building2,
  ClipboardCheck,
  ClipboardList,
  CreditCard,
  FileText,
  GraduationCap,
  TicketPercent,
  Image,
  KeyRound,
  LayoutGrid,
  LifeBuoy,
  Lock,
  MapPin,
  Medal,
  MessageSquare,
  Newspaper,
  Scale,
  ScrollText,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  UserRound,
  Users,
  Vote,
  Wallet,
} from "lucide-react";

type DashboardNavIconProps = {
  icon: DashboardNavIconId;
  className?: string;
};

/** Lucide glyphs for sidebar nav — one clear metaphor per item. */
const NAV_ICONS: Record<DashboardNavIconId, LucideIcon> = {
  dashboard: LayoutGrid,
  marketplace: Briefcase,
  jobs: Briefcase,
  "locked-jobs": Lock,
  proposals: FileText,
  applications: ClipboardList,
  contracts: ClipboardCheck,
  bookings: ClipboardCheck,
  messages: MessageSquare,
  profile: UserRound,
  verification: BadgeCheck,
  "background-check": ShieldCheck,
  portfolio: Image,
  reviews: Star,
  earnings: Wallet,
  payments: Wallet,
  membership: CreditCard,
  subscriptions: CreditCard,
  discount: TicketPercent,
  shop: ShoppingBag,
  support: LifeBuoy,
  settings: Settings,
  users: Users,
  pilots: GraduationCap,
  clients: Building2,
  disputes: Scale,
  squadron: Vote,
  achievements: Medal,
  certificates: ScrollText,
  wings: Sparkles,
  onboarding: ClipboardList,
  waitlist: ClipboardList,
  reports: BarChart3,
  cms: Newspaper,
  permissions: KeyRound,
  regions: MapPin,
};

export function DashboardNavIcon({ icon, className }: DashboardNavIconProps) {
  const Glyph = NAV_ICONS[icon] ?? LayoutGrid;
  return (
    <span className={cn("dashboard-nav-icon", className)} aria-hidden>
      <AppIcon
        icon={Glyph}
        className="dashboard-nav-icon-svg"
        strokeWidth={1.75}
      />
    </span>
  );
}
