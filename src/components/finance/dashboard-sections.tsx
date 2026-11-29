"use client";

import { useEffect, useId, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { ChevronDown, ChevronUp, GripVertical } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { db, getMeta, setMeta } from "@/lib/local/db";
import { cn } from "@/lib/utils";

const labels = {
  bills: "Upcoming bills",
  activity: "Recent transactions",
  trackers: "Trackers",
  budgets: "Budgets",
  accounts: "Accounts",
};
type Section = keyof typeof labels;
type Layout = { order: Section[]; hidden: Section[] };
const defaults: Layout = { order: ["bills", "activity", "trackers", "budgets", "accounts"], hidden: [] };
const layoutKey = "dashboardLayout";

function isSection(value: unknown): value is Section {
  return typeof value === "string" && Object.hasOwn(labels, value);
}

async function readLayout(): Promise<Layout> {
  const saved = await getMeta<unknown>(layoutKey);
  if (!saved || typeof saved !== "object" || !("order" in saved) || !("hidden" in saved)) return defaults;
  const order = Array.isArray(saved.order) ? saved.order.filter(isSection) : [];
  const hidden = Array.isArray(saved.hidden) ? saved.hidden.filter(isSection) : [];
  return { order: [...new Set([...order, ...defaults.order])], hidden };
}

export function DashboardSections({ sections }: { sections: Record<Section, ReactNode> }) {
  const { order, hidden } = useLiveQuery(readLayout) ?? defaults;

  return (
    <section aria-label="Dashboard sections" className="flex flex-col gap-4 lg:block lg:columns-2">
      {order.filter(section => !hidden.includes(section)).map(section => (
        <div key={section} className="min-w-0 empty:hidden lg:mb-4 lg:break-inside-avoid">
          {sections[section]}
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
        <CardTitle className="text-lg font-semibold">{title}</CardTitle>
        <CardAction className="flex items-center gap-1 md:-my-2 md:self-center">
          {action}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="hidden size-11 md:inline-flex"
            aria-label={`${collapsed ? "Expand" : "Collapse"} ${title}`}
            aria-expanded={!collapsed}
            aria-controls={contentId}
            onClick={() => setCollapsed(value => !value)}
          >
            {collapsed ? <ChevronDown aria-hidden /> : <ChevronUp aria-hidden />}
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
type Drag = { from: number; to: number; delta: number; height: number; slot: number };

export function DashboardSectionEditor() {
  const layout = useLiveQuery(readLayout);
  const { order, hidden } = layout ?? defaults;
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
    const section = order[from];
    if (!section || from === to || to < 0 || to >= order.length) return;
    save(current => {
      const next = current.order.filter(item => item !== section);
      next.splice(to, 0, section);
      return { ...current, order: next };
    });
    setAnnouncement(`${labels[section]} moved to position ${to + 1}.`);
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
      <ol ref={list} role="list" className="relative grid gap-1.5">
        {order.map((section, index) => {
          const moving = drag?.from === index;
          const displacement = drag
            ? index === drag.from ? `${drag.delta}px`
              : index >= drag.to && index < drag.from ? `calc(${drag.height}px + 0.375rem)`
              : index <= drag.to && index > drag.from ? `calc(-${drag.height}px - 0.375rem)`
              : undefined
            : undefined;
          return (
            <li
              key={section}
              data-layout-section={section}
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
              <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={!hidden.includes(section)}
                  className="size-4 shrink-0 accent-primary"
                  onChange={(event) => {
                    const checked = event.currentTarget.checked;
                    save(current => ({
                      ...current,
                      hidden: checked ? current.hidden.filter(item => item !== section) : [...current.hidden, section],
                    }));
                  }}
                />
                {labels[section]}
              </label>
              <Button size="icon" variant="ghost" className="size-11 aria-disabled:opacity-40" aria-label={`Move ${labels[section]} up`} aria-disabled={index === 0} onClick={() => move(index, index - 1)}>
                <ChevronUp />
              </Button>
              <Button size="icon" variant="ghost" className="size-11 aria-disabled:opacity-40" aria-label={`Move ${labels[section]} down`} aria-disabled={index === order.length - 1} onClick={() => move(index, index + 1)}>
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
