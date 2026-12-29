import {
  Book,
  Briefcase,
  Car,
  CircleDot,
  Coffee,
  Coins,
  Dumbbell,
  Film,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Laptop,
  Music,
  Phone,
  Plane,
  Receipt,
  Shield,
  ShoppingBag,
  Sparkles,
  Store,
  Tag,
  TrendingUp,
  Users,
  Utensils,
  Wallet,
  type LucideIcon,
} from "lucide-react";

const ICON_MAP: Record<string, LucideIcon> = {
  utensils: Utensils,
  coffee: Coffee,
  car: Car,
  "shopping-bag": ShoppingBag,
  receipt: Receipt,
  "heart-pulse": HeartPulse,
  "graduation-cap": GraduationCap,
  film: Film,
  sparkles: Sparkles,
  users: Users,
  home: Home,
  phone: Phone,
  gift: Gift,
  plane: Plane,
  dumbbell: Dumbbell,
  music: Music,
  book: Book,
  shield: Shield,
  briefcase: Briefcase,
  laptop: Laptop,
  store: Store,
  wallet: Wallet,
  "trending-up": TrendingUp,
  coins: Coins,
  "circle-dot": CircleDot,
  tag: Tag,
};

export function CategoryIcon({
  name,
  className = "h-4 w-4",
  style,
}: {
  name: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  const Icon = ICON_MAP[name] ?? Tag;
  return <Icon className={className} style={style} aria-hidden="true" />;
}
