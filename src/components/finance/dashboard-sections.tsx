"use client";

import { Fragment, useEffect, useId, useRef, useState, useSyncExternalStore, type PointerEvent, type ReactNode } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { ChevronDown, ChevronUp, GripVertical } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { db, getMeta, setMeta } from "@/lib/local/db";
import { cn } from "@/lib/utils";

const labels = {
  cashflow: "Cash flow",
  bills: "Upcoming bills",
  activity: "Recent transactions",
  trackers: "Trackers",
  budgets: "Budgets",
  accounts: "Accounts",
};
type Section = keyof typeof labels;
const pairs = {
  bills: { sections: ["bills", "budgets"], label: "Bills and Budgets" },
  cashflow: { sections: ["cashflow", "trackers"], label: "Cash flow and Trackers" },
} satisfies Record<string, { sections: Section[]; label: string }>;
type Pair = keyof typeof pairs;
const pairKeys: Pair[] = ["bills", "cashflow"];
type Layout = { order: Section[]; mobileOrder?: Section[]; hidden: Section[]; paired: Record<Pair, boolean> };
const defaults: Layout = {
  order: ["cashflow", "bills", "activity", "trackers", "budgets", "accounts"],
  hidden: [],
  paired: { bills: true, cashflow: false },
};
const layoutKey = "dashboardLayout";
const mobileQuery = "(width < 48rem)";

function subscribeToMobile(change: () => void) {
  const media = window.matchMedia(mobileQuery);
  media.addEventListener("change", change);
  return () => media.removeEventListener("change", change);
}

function useMobileLayout() {
  return useSyncExternalStore(subscribeToMobile, () => window.matchMedia(mobileQuery).matches, () => false);
}

function isSection(value: unknown): value is Section {
  return typeof value === "string" && Object.hasOwn(labels, value);
}

async function readLayout(): Promise<Layout> {
  const saved = await getMeta<unknown>(layoutKey);
  if (!saved || typeof saved !== "object") return defaults;
  const order = "order" in saved && Array.isArray(saved.order) ? saved.order.filter(isSection) : [];
  const hidden = "hidden" in saved && Array.isArray(saved.hidden) ? saved.hidden.filter(isSection) : [];
  const paired = "paired" in saved ? saved.paired : null;
  const mobileOrder = "mobileOrder" in saved && Array.isArray(saved.mobileOrder) ? saved.mobileOrder.filter(isSection) : null;
  const completeOrder = (sections: Section[]) => [...new Set([...sections, ...defaults.order])];
  return {
    order: completeOrder(order.includes("cashflow") ? order : ["cashflow", ...order]),
    mobileOrder: mobileOrder ? completeOrder(mobileOrder) : undefined,
    hidden,
    paired: {
      bills: paired && typeof paired === "object" && "bills" in paired && typeof paired.bills === "boolean" ? paired.bills : defaults.paired.bills,
      cashflow: paired && typeof paired === "object" && "cashflow" in paired && typeof paired.cashflow === "boolean" ? paired.cashflow : defaults.paired.cashflow,
    },
  };
}

type Row =
  | { kind: "section"; key: Section; sections: [Section] }
  | { kind: "pair"; key: Pair; sections: Section[] };

function layoutRows(layout: Layout, mobile: boolean): Row[] {
  const rows: Row[] = [];
  const paired = new Set<Pair>();
  const order = mobile ? layout.mobileOrder ?? layout.order : layout.order;
  for (const section of order) {
    if (!mobile && section === "cashflow") continue;
    const pair = mobile && pairKeys.find(key => layout.paired[key] && pairs[key].sections.some(member => member === section));
    if (!pair) {
      rows.push({ kind: "section", key: section, sections: [section] });
    } else if (!paired.has(pair)) {
      paired.add(pair);
      rows.push({ kind: "pair", key: pair, sections: order.filter(member => pairs[pair].sections.some(item => item === member)) });
    }
  }
  return rows;
}

export function DashboardSections({
  sections,
  mobileSummaries,
}: {
  sections: Record<Section, ReactNode>;
  mobileSummaries: Record<"bills" | "budgets" | "cashflow" | "trackers", ReactNode>;
}) {
  const layout = useLiveQuery(readLayout) ?? defaults;
  const mobile = useMobileLayout();
  const panels = layoutRows(layout, mobile).flatMap(row => {
    const visible = row.sections.filter(section => !layout.hidden.includes(section));
    const children = visible.flatMap(section => {
      const showSummary = mobile && (section === "bills" || section === "budgets" || (row.kind === "pair" && (section === "trackers" || (section === "cashflow" && visible.length === 2))));
      const content = showSummary ? mobileSummaries[section] : sections[section];
      return content ? [<Fragment key={section}>{content}</Fragment>] : [];
    });

    if (!children.length) return [];
    return [
      <div
        key={row.key}
        className={cn("min-w-0 lg:grid",
          children.length === 2 ? "grid grid-cols-2 gap-3" : mobile && "[&>a]:aspect-auto [&>a]:min-h-32")}
      >
        {children}
      </div>,
    ];
  });
  // Desktop reads down the left column first, then down the right.
  const leftCount = Math.min(2, Math.ceil(panels.length / 2));
  const columns = [panels.slice(0, leftCount), panels.slice(leftCount)].filter(column => column.length);

  return (
    <section aria-label="Dashboard sections" className={cn("flex flex-col gap-4 lg:grid", columns.length === 2 && "lg:grid-cols-2")}>
      {columns.map((column, index) => (
        <div key={index} className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-4 lg:[&>:last-child]:grow">
          {column}
        </div>
      ))}
    </section>
  );
}

export function DashboardSectionCard({
  section,
  action,
  children,
  className,
  contentClassName,
}: {
  section: Section;
  action: ReactNode;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const contentId = useId();
  const title = labels[section];

  return (
    <Card className={cn(className, collapsed && "md:gap-0")}>
      <CardHeader className="md:items-center md:gap-x-2">
        <CardTitle className="text-base font-semibold tracking-tight">
          <h2>{title}</h2>
        </CardTitle>
        <CardAction className="flex items-center gap-0.5 md:-my-2 md:self-center">
          {action}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="hidden size-9 text-muted-foreground/70 hover:text-foreground md:inline-flex"
            aria-label={`${collapsed ? "Expand" : "Collapse"} ${title}`}
            title={collapsed ? `Expand ${title}` : `Collapse ${title}`}
            aria-expanded={!collapsed}
            aria-controls={contentId}
            onClick={() => setCollapsed(value => !value)}
          >
            {collapsed ? <ChevronDown className="size-4" aria-hidden /> : <ChevronUp className="size-4" aria-hidden />}
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent id={contentId} className={cn(contentClassName, collapsed && "md:hidden")}>
        {children}
      </CardContent>
    </Card>
  );
}

type Gesture = { pointer: number; from: number; to: number; startY: number };
type Drag = { from: number; to: number; delta: number; height: number; slot: number; shift: number };

export function DashboardSectionEditor() {
  const layout = useLiveQuery(readLayout);
  const mobile = useMobileLayout();
  const rows = layoutRows(layout ?? defaults, mobile);
  const { hidden, paired } = layout ?? defaults;
  const [drag, setDrag] = useState<Drag | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const gesture = useRef<Gesture | null>(null);
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    function cancel(event: KeyboardEvent) {
      if (event.key !== "Escape" || !gesture.current) return;
      gesture.current = null;
      setDrag(null);
    }
    window.addEventListener("keydown", cancel);
    return () => window.removeEventListener("keydown", cancel);
  }, []);

  function save(change: (current: Layout) => Layout) {
    void db.transaction("rw", db.meta, async () => {
      await setMeta(layoutKey, change(await readLayout()));
    }).catch(() => toast.error("Could not save the dashboard layout."));
  }

  function move(from: number, to: number) {
    const row = rows[from];
    const target = rows[to];
    if (!row || !target || from === to) return;
    save(current => {
      const currentRows = layoutRows(current, mobile);
      const targetIndex = currentRows.findIndex(item => item.kind === target.kind && item.key === target.key);
      if (targetIndex < 0) return current;
      const anchor = currentRows[targetIndex + (to > from ? 1 : 0)]?.sections[0];
      const order = mobile ? current.mobileOrder ?? current.order : current.order;
      const next = order.filter(section => !row.sections.includes(section));
      const insertAt = anchor ? next.indexOf(anchor) : next.length;
      if (insertAt < 0) return current;
      next.splice(insertAt, 0, ...row.sections);
      return mobile ? { ...current, mobileOrder: next } : { ...current, order: next };
    });
    setAnnouncement(`${row.kind === "pair" ? pairs[row.key].label : labels[row.key]} moved to position ${to + 1}.`);
  }

  function toggleVisibility(section: Section, checked: boolean) {
    save(current => ({
      ...current,
      hidden: checked ? current.hidden.filter(item => item !== section) : [...new Set([...current.hidden, section])],
    }));
  }

  function swapPair(pair: Pair) {
    const [first, second] = pairs[pair].sections;
    save(current => ({
      ...current,
      mobileOrder: (current.mobileOrder ?? current.order).map(section => section === first ? second : section === second ? first : section),
    }));
    setAnnouncement(`${pairs[pair].label} swapped.`);
  }

  function start(event: PointerEvent<HTMLSpanElement>, from: number) {
    if (!event.isPrimary || event.button !== 0 || gesture.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    gesture.current = { pointer: event.pointerId, from, to: from, startY: event.clientY };
  }

  function update(event: PointerEvent<HTMLSpanElement>) {
    const active = gesture.current;
    const container = list.current;
    if (!active || active.pointer !== event.pointerId || !container) return;
    const rows = Array.from(container.querySelectorAll<HTMLElement>("[data-layout-section]"));
    const row = rows[active.from];
    if (!row) return;
    const delta = event.clientY - active.startY;
    if (!drag && Math.abs(delta) < 5) return;
    const center = row.offsetTop + row.offsetHeight / 2 + delta;
    const to = rows.filter(item => item !== row && center >= item.offsetTop + item.offsetHeight / 2).length;
    const target = rows[to];
    const height = row.offsetHeight;
    active.to = to;
    setDrag({
      from: active.from,
      to,
      height,
      delta: Math.max(-row.offsetTop, Math.min(delta, container.clientHeight - height - row.offsetTop)),
      slot: target.offsetTop + (to > active.from ? target.offsetHeight - height : 0),
      shift: height + Number.parseFloat(getComputedStyle(container).rowGap),
    });
  }

  function finish(event: PointerEvent<HTMLSpanElement>, drop: boolean) {
    const active = gesture.current;
    if (!active || active.pointer !== event.pointerId) return;
    gesture.current = null;
    setDrag(null);
    if (drop) move(active.from, active.to);
  }

  if (!layout) return <Skeleton className="h-60 w-full" />;

  return (
    <div id="dashboard-section-editor" className="flex flex-col gap-3">
      <span className="sr-only" role="status">{announcement}</span>
      {mobile && (
        <fieldset className="grid gap-1">
          <legend className="text-sm font-semibold">Keep in one row</legend>
          {pairKeys.map(pair => (
            <label key={pair} className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={paired[pair]}
                className="size-4 shrink-0 accent-primary"
                onChange={event => {
                  const checked = event.currentTarget.checked;
                  save(current => ({ ...current, paired: { ...current.paired, [pair]: checked } }));
                }}
              />
              {pairs[pair].label}
            </label>
          ))}
        </fieldset>
      )}
      <ol ref={list} role="list" className="relative grid gap-1.5">
        {rows.map((row, index) => {
          const title = row.kind === "pair" ? pairs[row.key].label : labels[row.key];
          const moving = drag?.from === index;
          const displacement = drag
            ? index === drag.from ? `${drag.delta}px`
              : index >= drag.to && index < drag.from ? `${drag.shift}px`
              : index <= drag.to && index > drag.from ? `${-drag.shift}px`
              : undefined
            : undefined;
          return (
            <li
              key={row.key}
              data-layout-section={row.key}
              style={displacement ? { translate: `0 ${displacement}` } : undefined}
              className={cn("relative grid min-h-13 grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center rounded-lg bg-muted px-0.5", moving && "z-10 shadow-lg")}
            >
              <span
                aria-hidden
                className={cn("grid size-11 touch-none cursor-grab select-none place-items-center rounded-md text-muted-foreground hover:bg-accent", moving && "cursor-grabbing")}
                onPointerDown={event => start(event, index)}
                onPointerMove={update}
                onPointerUp={event => finish(event, true)}
                onPointerCancel={event => finish(event, false)}
                onLostPointerCapture={event => finish(event, false)}
              >
                <GripVertical className="size-4" />
              </span>
              <div className={cn("min-w-0", row.kind === "pair" && "py-1")}>
                {row.sections.map(section => (
                  <label key={section} className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium">
                    <input
                      type="checkbox"
                      checked={!hidden.includes(section)}
                      className="size-4 shrink-0 accent-primary"
                      onChange={event => toggleVisibility(section, event.currentTarget.checked)}
                    />
                    {labels[section]}
                  </label>
                ))}
                {row.kind === "pair" && (
                  <Button type="button" variant="ghost" className="min-h-11 px-2 text-xs" onClick={() => swapPair(row.key)} aria-label={`Swap ${title}`}>
                    Swap cards
                  </Button>
                )}
              </div>
              <Button size="icon" variant="ghost" className="size-11 aria-disabled:opacity-40" aria-label={`Move ${title} up`} aria-disabled={index === 0} onClick={() => move(index, index - 1)}>
                <ChevronUp />
              </Button>
              <Button size="icon" variant="ghost" className="size-11 aria-disabled:opacity-40" aria-label={`Move ${title} down`} aria-disabled={index === rows.length - 1} onClick={() => move(index, index + 1)}>
                <ChevronDown />
              </Button>
            </li>
          );
        })}
        {drag && (
          <li role="presentation" aria-hidden className="pointer-events-none absolute inset-x-0 rounded-lg border-2 border-dashed border-primary" style={{ top: drag.slot, height: drag.height }} />
        )}
      </ol>
      <Button variant="outline" className="min-h-11 self-end" onClick={() => { save(() => defaults); setAnnouncement("Layout reset."); }}>
        Reset layout
      </Button>
    </div>
  );
}
