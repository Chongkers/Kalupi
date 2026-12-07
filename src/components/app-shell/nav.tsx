"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, ChartPie, Goal, House, List, PhilippinePeso, ReceiptText, SlidersHorizontal } from "lucide-react";
import { AddEntryLink } from "@/components/finance/add-entry";
import { cn } from "@/lib/utils";

const sidebarItems = [
  { href: "/app", label: "Dashboard", icon: House },
  { href: "/transactions", label: "Transactions", icon: List },
  { href: "/budgets", label: "Budget", icon: ChartPie },
  { href: "/bills", label: "Bills", icon: ReceiptText },
  { href: "/trackers", label: "Trackers", icon: Goal },
  { href: "/history", label: "History", icon: CalendarDays },
  { href: "/settings", label: "Settings", icon: SlidersHorizontal },
];

// Roadmap Phase 2: Dashboard · Transactions · Trackers · History
const bottomItems = [
  { href: "/app", label: "Dashboard", icon: House },
  { href: "/transactions", label: "Transactions", icon: List },
  { href: "/trackers", label: "Trackers", icon: Goal },
  { href: "/history", label: "History", icon: CalendarDays },
];

type IsActive = (href: string) => boolean;
const noneActive: IsActive = () => false;

function useIsActive(): IsActive {
  const pathname = usePathname();
  return (href) => (href === "/app" ? pathname === "/app" : pathname.startsWith(href));
}

// The current URL is only known at request time on dynamic routes like /transactions/[id],
// so the links prerender without a highlight and the active one lights up when it streams in.
function WithActive({ render }: { render: (isActive: IsActive) => React.ReactNode }) {
  return render(useIsActive());
}

/** Desktop sidebar links. */
export function SidebarNav() {
  return (
    <Suspense fallback={<SidebarLinks isActive={noneActive} />}>
      <WithActive render={(isActive) => <SidebarLinks isActive={isActive} />} />
    </Suspense>
  );
}

function SidebarLinks({ isActive }: { isActive: IsActive }) {
  return (
    <nav className="flex flex-col gap-1">
      {sidebarItems.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          aria-current={isActive(href) ? "page" : undefined}
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent",
            "aria-[current=page]:bg-accent aria-[current=page]:text-accent-foreground"
          )}
        >
          <Icon className="size-4" />
          {label}
        </Link>
      ))}
    </nav>
  );
}

/** Mobile bottom bar: two icon tabs, the add button (₱), two icon tabs. Names are in aria-label. */
export function BottomNav() {
  return (
    <Suspense fallback={<BottomLinks isActive={noneActive} />}>
      <WithActive render={(isActive) => <BottomLinks isActive={isActive} />} />
    </Suspense>
  );
}

function BottomLinks({ isActive }: { isActive: IsActive }) {
  const [left, right] = [bottomItems.slice(0, 2), bottomItems.slice(2)];

  const tab = ({ href, label, icon: Icon }: (typeof bottomItems)[number]) => (
    <Link
      key={href}
      href={href}
      aria-current={isActive(href) ? "page" : undefined}
      aria-label={label}
      title={label}
      className="flex flex-1 items-center justify-center py-4 text-muted-foreground aria-[current=page]:text-primary"
    >
      <Icon className="size-6" />
    </Link>
  );

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden print:hidden">
      <div className="mx-auto flex max-w-md items-center px-2">
        {left.map(tab)}
        <div className="relative min-w-14 flex-1 self-stretch">
          <AddEntryLink
            aria-label="Add entry"
            className="group pointer-events-none absolute -top-3 bottom-0 left-1/2 z-10 flex w-14 -translate-x-1/2 flex-col items-center rounded-full pt-4 text-primary-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background dark:text-background"
          >
            <svg
              viewBox="0 0 114 68"
              aria-hidden="true"
              className="absolute inset-y-0 left-1/2 h-full w-[7.125rem] -translate-x-1/2 fill-primary"
            >
              <path
                className="pointer-events-auto"
                d="M29 28A28 28 0 0 1 85 28C85 49 94 68 114 68H0C20 68 29 49 29 28Z"
              />
            </svg>
            <PhilippinePeso aria-hidden="true" className="relative size-5 motion-safe:transition-transform motion-safe:group-active:scale-95" />
          </AddEntryLink>
        </div>
        {right.map(tab)}
      </div>
    </nav>
  );
}
