import {
  Baby,
  Banknote,
  BookOpen,
  Briefcase,
  Bus,
  Car,
  Clapperboard,
  Coffee,
  Coins,
  CupSoda,
  Dumbbell,
  Ellipsis,
  Fuel,
  Gamepad2,
  Gift,
  GraduationCap,
  HandCoins,
  HeartPulse,
  House,
  Landmark,
  Laptop,
  type LucideIcon,
  Music,
  PawPrint,
  PiggyBank,
  Pill,
  Plane,
  Receipt,
  Shirt,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Tag,
  Utensils,
  Wallet,
  Wifi,
  Zap,
} from "lucide-react";
import {
  ACCOUNT_STYLES,
  categoryStyle,
  type CategoryColor,
  type CategoryIconKey,
} from "@/lib/finance/category-style";
import type { AccountKind, CategoryKind } from "@/lib/finance/types";
import { cn } from "@/lib/utils";

export const ICONS: Record<CategoryIconKey | "banknote" | "landmark", LucideIcon> = {
  utensils: Utensils,
  coffee: Coffee,
  "cup-soda": CupSoda,
  "shopping-cart": ShoppingCart,
  bus: Bus,
  car: Car,
  fuel: Fuel,
  plane: Plane,
  zap: Zap,
  wifi: Wifi,
  smartphone: Smartphone,
  house: House,
  "heart-pulse": HeartPulse,
  pill: Pill,
  dumbbell: Dumbbell,
  "shopping-bag": ShoppingBag,
  shirt: Shirt,
  gift: Gift,
  clapperboard: Clapperboard,
  gamepad: Gamepad2,
  music: Music,
  "book-open": BookOpen,
  "graduation-cap": GraduationCap,
  baby: Baby,
  "paw-print": PawPrint,
  receipt: Receipt,
  briefcase: Briefcase,
  laptop: Laptop,
  coins: Coins,
  "hand-coins": HandCoins,
  "piggy-bank": PiggyBank,
  wallet: Wallet,
  tag: Tag,
  ellipsis: Ellipsis,
  banknote: Banknote,
  landmark: Landmark,
};

// Written out in full so Tailwind sees every class
export const COLOR_CLASSES: Record<CategoryColor, { chip: string; bare: string; swatch: string }> = {
  blue: { chip: "bg-cat-blue/15 text-cat-blue", bare: "text-cat-blue", swatch: "bg-cat-blue" },
  orange: { chip: "bg-cat-orange/15 text-cat-orange", bare: "text-cat-orange", swatch: "bg-cat-orange" },
  aqua: { chip: "bg-cat-aqua/15 text-cat-aqua", bare: "text-cat-aqua", swatch: "bg-cat-aqua" },
  yellow: { chip: "bg-cat-yellow/15 text-cat-yellow", bare: "text-cat-yellow", swatch: "bg-cat-yellow" },
  magenta: { chip: "bg-cat-magenta/15 text-cat-magenta", bare: "text-cat-magenta", swatch: "bg-cat-magenta" },
  green: { chip: "bg-cat-green/15 text-cat-green", bare: "text-cat-green", swatch: "bg-cat-green" },
  violet: { chip: "bg-cat-violet/15 text-cat-violet", bare: "text-cat-violet", swatch: "bg-cat-violet" },
  red: { chip: "bg-cat-red/15 text-cat-red", bare: "text-cat-red", swatch: "bg-cat-red" },
};

/** Distinct shades of green so multiple green categories (e.g. Salary, Allowance, Groceries) don't look identical. */
const GREEN_SHADES = [
  "text-emerald-600 dark:text-emerald-400",
  "text-green-600 dark:text-green-400",
  "text-lime-600 dark:text-lime-400",
  "text-teal-600 dark:text-teal-400",
] as const;

function greenShadeFor(name: string): string {
  let hash = 0;
  for (const ch of name.trim().toLowerCase()) hash = (hash * 31 + ch.charCodeAt(0)) | 0;
  return GREEN_SHADES[Math.abs(hash) % GREEN_SHADES.length];
}

const SIZES = {
  xs: { box: "size-5 rounded-md", icon: "size-3" },
  sm: { box: "size-8 rounded-lg", icon: "size-4" },
  md: { box: "size-9 rounded-[10px]", icon: "size-[18px]" },
};

type Size = keyof typeof SIZES;

/** An icon with optional tinted box (`bare` renders just the crisp SVG without a background fill). */
export function IconChip({
  icon,
  color,
  size = "md",
  bare = false,
  colorOverride,
  className,
}: {
  icon: keyof typeof ICONS;
  color: CategoryColor;
  size?: Size;
  bare?: boolean;
  colorOverride?: string;
  className?: string;
}) {
  const Icon = ICONS[icon];
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center",
        bare ? "size-7" : SIZES[size].box,
        colorOverride ?? (bare ? COLOR_CLASSES[color].bare : COLOR_CLASSES[color].chip),
        className,
      )}
    >
      <Icon className={bare ? "size-5" : SIZES[size].icon} aria-hidden />
    </span>
  );
}

export function CategoryIcon({
  category,
  size,
  bare = false,
  className,
}: {
  category: { name: string; kind?: CategoryKind; icon?: string | null; color?: string | null };
  size?: Size;
  bare?: boolean;
  className?: string;
}) {
  const style = categoryStyle(category);
  const shade = bare && style.color === "green" ? greenShadeFor(category.name) : undefined;
  return <IconChip icon={style.icon} color={style.color} size={size} bare={bare} colorOverride={shade} className={className} />;
}

export function AccountIcon({ kind, size, className }: { kind: AccountKind; size?: Size; className?: string }) {
  const style = ACCOUNT_STYLES[kind];
  return <IconChip icon={style.icon} color={style.color} size={size} className={className} />;
}
