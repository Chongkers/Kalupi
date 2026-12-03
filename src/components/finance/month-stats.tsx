"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowDownRight,
  ArrowUpRight,
  Banknote,
  Flame,
  Gauge,
  Maximize2,
  Pencil,
  Target,
  TriangleAlert,
} from "lucide-react";
import { dayOfMonth, type DateString } from "@/lib/dates";
import type { BudgetSummary } from "@/lib/finance/budget";
import { formatPeso, formatSignedPeso } from "@/lib/money";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const statLabel = "text-base font-semibold leading-tight text-foreground";
const statAmount = "text-[clamp(1.125rem,2vw,1.5rem)] leading-tight font-bold tracking-tight tabular-nums [overflow-wrap:anywhere]";
const pill =
  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium";

/** One bar per day of the month; days still to come are empty track, today is outlined. */
function DailyBars({
  days,
  today,
  direction,
}: {
  days: number[];
  today: number;
  direction: "in" | "out";
}) {
  const max = Math.max(...days, 1);
  return (
    <div
      className="flex h-20 items-end gap-0.5 sm:h-24"
      role="img"
      aria-label="Daily totals this month"
    >
      {days.map((amount, i) => {
        const day = i + 1;
        const future = day > today;
        const height =
          future || amount === 0 ? 8 : Math.max(12, (amount / max) * 100);
        return (
          <div
            key={day}
            title={
              future
                ? `Day ${day}`
                : `Day ${day}: ${formatPeso(amount, { whole: true })}`
            }
            className={cn(
              "flex-1 rounded-t-[4px] rounded-b-[1px] transition-opacity hover:opacity-100",
              future || amount === 0
                ? "bg-muted"
                : direction === "in"
                  ? "bg-income opacity-80"
                  : "bg-expense opacity-80",
              day === today && "ring-1 ring-foreground/40",
            )}
            style={{ height: `${height}%` }}
          />
        );
      })}
    </div>
  );
}

/** "▲ 12% vs Sep" chip. Rising income is good; rising spending is not. */
function Change({
  now,
  before,
  beforeLabel,
  direction,
}: {
  now: number;
  before: number;
  beforeLabel: string;
  direction: "in" | "out";
}) {
  if (before === 0) return null;
  const percent = Math.round(((now - before) / before) * 100);
  const up = percent > 0;
  const good = direction === "in" ? up : !up;
  const Arrow = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={cn(
        pill,
        percent === 0
          ? "bg-muted text-muted-foreground"
          : good
            ? "bg-income/15 text-income"
            : "bg-expense/15 text-expense",
      )}
    >
      <Arrow className="size-3.5" />
      {Math.abs(percent)}% vs {beforeLabel}
    </span>
  );
}

export function weeklyTotals(days: number[]) {
  return Array.from({ length: Math.ceil(days.length / 7) }, (_, index) => {
    const offset = index * 7;
    return {
      start: offset + 1,
      end: Math.min(offset + 7, days.length),
      total: days.slice(offset, offset + 7).reduce((sum, amount) => sum + amount, 0),
    };
  });
}

export function CashFlowWeekBars({
  direction,
  weeks,
  peak,
  compact = false,
}: {
  direction: "in" | "out";
  weeks: ReturnType<typeof weeklyTotals>;
  peak: number;
  compact?: boolean;
}) {
  const color = direction === "in" ? "bg-income" : "bg-expense";

  return (
    <div aria-hidden="true" className={cn("flex items-end justify-around border-b border-border", compact ? "h-2.5" : "mt-auto h-9")}>
      {weeks.map(({ start, total }) => (
        <span
          key={start}
          className={cn("w-2 max-w-[12%] rounded-t-sm", total === 0 ? "bg-muted-foreground/25" : color)}
          style={{ height: total === 0 ? 2 : `${(total / peak) * 100}%` }}
        />
      ))}
    </div>
  );
}

export function FlowStat({
  direction,
  days,
  weeks,
  peak,
  today,
  lastMonthToDate,
  lastMonthLabel,
  footer,
  compact = false,
}: {
  direction: "in" | "out";
  days: number[];
  weeks: ReturnType<typeof weeklyTotals>;
  peak: number;
  today: DateString;
  lastMonthToDate: number;
  lastMonthLabel: string;
  footer: React.ReactNode;
  compact?: boolean;
}) {
  const { day } = dayOfMonth(today);
  const [selected, setSelected] = useState<number>();
  const total = weeks.reduce((sum, week) => sum + week.total, 0);
  const label = direction === "in" ? "Money in" : "Money out";
  const amount = formatSignedPeso(total, direction);
  const amountColor = direction === "in" ? "text-income" : "text-expense";
  const selection = weeks.find(week => week.start === selected);
  return (
    <div className={cn("min-w-0", compact ? "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-1" : "flex flex-col gap-1.5")}>
      <span className={cn("text-muted-foreground", compact ? "text-xs leading-3.5" : "text-sm")}>{label}</span>
      <span className={cn(compact ? "col-start-1 row-start-2 text-sm leading-4 font-semibold tabular-nums wrap-anywhere" : statAmount, amountColor)}>
        {amount}
      </span>
      <div className={compact ? "col-span-2 row-start-3" : "mt-auto"}>
        <CashFlowWeekBars direction={direction} weeks={weeks} peak={peak} compact={compact} />
      </div>
      <Dialog>
        <DialogTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            className={cn(
              "text-muted-foreground",
              compact ? "col-start-2 row-span-2 row-start-1 size-7" : "min-h-8 self-start px-1",
            )}
            aria-label={`Breakdown for ${label.toLowerCase()}`}
          >
            {!compact && "Breakdown"} <Maximize2 aria-hidden />
          </Button>
        </DialogTrigger>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
          <DialogHeader className="pr-8">
            <DialogTitle>{label} · Breakdown</DialogTitle>
            <DialogDescription>
              <span className={cn("font-semibold tabular-nums", amountColor)}>{amount}</span> this month
            </DialogDescription>
          </DialogHeader>
          <section className="grid gap-2">
            <h3 className="text-sm font-medium">Weekly breakdown</h3>
            <div className="flex gap-0.5" role="group" aria-label={`${label} by week`}>
              {weeks.map(({ start, end, total }) => (
                <button
                  key={start}
                  type="button"
                  aria-label={`${label}, days ${start} to ${end}, ${formatPeso(total)}`}
                  aria-pressed={selected === start}
                  onClick={() => setSelected(selected === start ? undefined : start)}
                  className="flex min-h-12 min-w-0 flex-1 flex-col items-center gap-1 rounded-sm text-[10px] whitespace-nowrap tabular-nums text-muted-foreground outline-ring hover:bg-accent focus-visible:outline-2 aria-pressed:bg-accent max-[374px]:text-[9px]"
                >
                  <span className="relative flex h-9 w-full justify-center overflow-hidden border-b border-border">
                    <span
                      style={{ height: `${(total / peak) * 100}%` }}
                      className={cn("absolute bottom-0 w-2 rounded-t-sm", direction === "in" ? "bg-income" : "bg-expense")}
                    />
                  </span>
                  {start}–{end}
                </button>
              ))}
            </div>
            <output className="text-xs text-muted-foreground empty:sr-only" aria-live="polite">
              {selection && <>{selection.start}–{selection.end} · {formatPeso(selection.total)}</>}
            </output>
          </section>
          <section className="grid gap-2">
            <h3 className="text-sm font-medium">Daily breakdown</h3>
            <DailyBars days={days} today={day} direction={direction} />
          </section>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
            <Change now={total} before={lastMonthToDate} beforeLabel={lastMonthLabel} direction={direction} />
            {footer}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** Days in a row with no spending, counting back from today (or yesterday, if today has some). */
export function noSpendStreak(expenseDays: number[], today: number): number {
  let streak = 0;
  for (let i = today - 1; i >= 0 && expenseDays[i] === 0; i--) streak++;
  return streak;
}

export function StreakPill({ days }: { days: number }) {
  if (days < 1) return null;
  return (
    <span className={cn(pill, "bg-primary/15 text-foreground")}>
      <Flame className="size-3.5 text-primary" />
      {days}-day no-spend streak
    </span>
  );
}

// Gauge geometry: a 270° arc opening at the bottom, drawn on a 100×100 viewBox
const SWEEP = 270;
const START = 135; // degrees clockwise from +x
const RADIUS = 40;

function pointOnArc(fraction: number, radius: number) {
  const angle = ((START + SWEEP * fraction) * Math.PI) / 180;
  return { x: 50 + radius * Math.cos(angle), y: 50 + radius * Math.sin(angle) };
}

/** Month budget as a dial, with a tick for where spending "should" be today and a status badge. */
export function BudgetDial({
  budget,
  today,
  committed = 0,
  showEdit = true,
}: {
  budget: BudgetSummary;
  today: DateString;
  /** Bills still to pay this month (v1.0.4): kept out of "Safe to spend" */
  committed?: number;
  showEdit?: boolean;
}) {
  const { day, of } = dayOfMonth(today);
  const daysLeft = of - day + 1; // today counts
  const left = budget.totalLimit - budget.totalSpent;
  const spendable = Math.max(0, left - committed);
  const over = left < 0;
  const pace = (day / of) * 100; // where an even spender would be by end of today
  const fill = Math.min(100, Math.max(0, budget.percentUsed));

  const status = over
    ? {
        label: "Over budget",
        icon: TriangleAlert,
        className: "bg-expense/15 text-expense",
      }
    : budget.percentUsed > pace + 10
      ? {
          label: "Spending fast",
          icon: Gauge,
          className: "bg-expense/15 text-expense",
        }
      : {
          label: "On track",
          icon: Target,
          className: "bg-income/15 text-income",
        };
  const StatusIcon = status.icon;

  // The pace tick crosses only the ring's band, so it never runs into the number in the middle
  const tickInner = pointOnArc(pace / 100, RADIUS - 5);
  const tickOuter = pointOnArc(pace / 100, RADIUS + 5);
  const percentText = `${budget.percentUsed}%`;

  return (
    <div className="flex flex-col gap-2">
      {/* Title row carries the status badge: the column beside the dial is too narrow for it */}
      <div className="flex items-center justify-between gap-2">
        <span className={statLabel}>Safe to spend</span>
        <span
          className={cn(pill, "shrink-0 whitespace-nowrap", status.className)}
        >
          <StatusIcon className="size-3.5" />
          {status.label}
        </span>
      </div>
      <div className="flex items-center gap-4">
        <div className="flex shrink-0 flex-col items-center">
          <div className="relative size-16 shrink-0">
            <svg viewBox="0 0 100 100" className="size-full" aria-hidden>
              <g
                transform={`rotate(${START} 50 50)`}
                fill="none"
                strokeWidth="9"
                strokeLinecap="round"
              >
                <circle
                  cx="50"
                  cy="50"
                  r={RADIUS}
                  pathLength={360}
                  strokeDasharray={`${SWEEP} 360`}
                  className="stroke-muted"
                />
                {fill > 0 && (
                  <circle
                    cx="50"
                    cy="50"
                    r={RADIUS}
                    pathLength={360}
                    strokeDasharray={`${(SWEEP * fill) / 100} 360`}
                    className={cn(
                      "motion-safe:transition-[stroke-dasharray] motion-safe:duration-300",
                      over ? "stroke-expense" : "stroke-primary",
                    )}
                  />
                )}
              </g>
              {/* Pace doesn't matter once the month's limit is gone */}
              {!over && (
                <line
                  x1={tickInner.x}
                  y1={tickInner.y}
                  x2={tickOuter.x}
                  y2={tickOuter.y}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  className="stroke-foreground/70"
                >
                  <title>{`Even pace for today: ${Math.round(pace)}%`}</title>
                </line>
              )}
            </svg>
            <Banknote className="absolute top-1/2 left-1/2 size-6 -translate-x-1/2 -translate-y-1/2 text-primary" aria-hidden />
          </div>
          <span className="-mt-2 text-sm font-semibold tabular-nums" aria-label={`${percentText} of budget used`}>
            {percentText}
          </span>
        </div>

        <div className="flex min-w-0 flex-col gap-1">
          <span className={cn(statAmount, over && "text-expense")}>
            {formatPeso(spendable, { whole: true })}
          </span>
          <span className="text-xs text-muted-foreground">
            {over ? `${formatPeso(-left, { whole: true })} over budget` : committed > 0 ? `After ${formatPeso(committed, { whole: true })} set aside for bills` : "Left this month"}
          </span>
        </div>
      </div>
      <div className="flex flex-wrap justify-between gap-x-2 gap-y-1 border-t pt-2 text-xs">
        <span className="text-muted-foreground">
          <span className="font-semibold text-foreground">{formatPeso(budget.totalSpent, { whole: true })}</span>
          {" of "}{formatPeso(budget.totalLimit, { whole: true })} spent
        </span>
        {!over && (
          <span className="font-semibold tabular-nums">
            {formatPeso(Math.floor(spendable / daysLeft), { whole: true })} a day
          </span>
        )}
      </div>
      {showEdit && (
        <Button asChild size="sm" variant="outline" className="self-start border-primary/40 text-primary hover:bg-primary/10 hover:text-primary">
          <Link href="/budgets">
            <Pencil /> Edit budget
          </Link>
        </Button>
      )}
    </div>
  );
}
