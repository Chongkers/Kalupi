"use client";

import { useState } from "react";
import Link from "next/link";
import { AlignLeft, ChevronRight, Gauge } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDay, type DateString } from "@/lib/dates";
import type { BudgetLine } from "@/lib/finance/budget";
import type { Category, Transaction } from "@/lib/finance/types";
import { setMeta } from "@/lib/local/db";
import { formatPeso } from "@/lib/money";
import { cn } from "@/lib/utils";
import { Amount } from "./amount";
import { CategoryIcon } from "./category-icon";

export type BudgetVisual = "bars" | "dials";

/** Budget row: bare icon, name, "₱6,200 of ₱8,000" (or "Over by ₱450"), and a bar that turns red when over. */
export function BudgetBar({
  line,
  showLeft,
  category,
  onClick,
}: {
  line: BudgetLine;
  showLeft?: boolean;
  category?: Category;
  onClick?: () => void;
}) {
  const percent = line.limit > 0 ? Math.min(100, (line.spent / line.limit) * 100) : line.spent > 0 ? 100 : 0;

  const content = (
    <>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="flex min-w-0 items-center gap-2">
          <CategoryIcon category={category ?? { name: line.name }} size="xs" bare />
          <span className="truncate font-medium">{line.name}</span>
        </span>
        <span className={cn("shrink-0 text-xs tabular-nums", line.over ? "font-semibold text-expense" : "text-muted-foreground")}>
          {line.over
            ? `${showLeft ? `${formatPeso(line.spent, { whole: true })} of ${formatPeso(line.limit, { whole: true })} · ` : ""}Over by ${formatPeso(-line.remaining, { whole: true })}`
            : `${formatPeso(line.spent, { whole: true })} of ${formatPeso(line.limit, { whole: true })}${showLeft ? ` · ${formatPeso(line.remaining, { whole: true })} left` : ""}`}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div
          className={cn("h-full rounded-full transition-[width] duration-300", line.over ? "bg-expense" : "bg-primary")}
          style={{ width: `${percent}%` }}
        />
      </div>
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="-mx-2 flex w-[calc(100%+1rem)] cursor-pointer flex-col gap-1.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-ring"
      >
        {content}
      </button>
    );
  }

  return <div className="flex flex-col gap-1.5">{content}</div>;
}

const DIAL_RADIUS = 30;
const DIAL_ARC = Math.PI * DIAL_RADIUS;

/** Compact 180-degree dial gauge for one budget category. Tappable to inspect category transactions. */
export function BudgetDialCard({
  line,
  category,
  onClick,
}: {
  line: BudgetLine;
  category?: Category;
  onClick?: () => void;
}) {
  const rawPercent = line.limit > 0 ? (line.spent / line.limit) * 100 : line.spent > 0 ? 100 : 0;
  const clamped = Math.min(100, Math.max(0, rawPercent));
  const offset = DIAL_ARC * (1 - clamped / 100);

  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-w-0 cursor-pointer flex-col items-center gap-1 rounded-xl px-1.5 py-2 text-center transition-colors hover:bg-muted/45 focus-visible:outline-2 focus-visible:outline-ring"
    >
      <div className="relative h-10 w-[4.5rem]">
        <svg viewBox="0 0 76 42" className="h-full w-full overflow-visible" aria-hidden="true">
          <path
            d="M 8 38 A 30 30 0 0 1 68 38"
            fill="none"
            stroke="currentColor"
            strokeWidth="6.5"
            strokeLinecap="round"
            className="text-muted"
          />
          <path
            d="M 8 38 A 30 30 0 0 1 68 38"
            fill="none"
            stroke="currentColor"
            strokeWidth="6.5"
            strokeLinecap="round"
            strokeDasharray={DIAL_ARC}
            strokeDashoffset={offset}
            className={cn("transition-[stroke-dashoffset] duration-300", line.over ? "text-expense" : "text-primary")}
          />
        </svg>
        <div className="absolute inset-x-0 bottom-0 flex flex-col items-center">
          <span className={cn("text-xs font-bold leading-none tabular-nums", line.over && "text-expense")}>
            {Math.round(rawPercent)}%
          </span>
        </div>
      </div>

      <span className="flex max-w-full items-center gap-1 text-xs font-medium leading-tight">
        <CategoryIcon category={category ?? { name: line.name }} size="xs" bare className="size-3.5" />
        <span className="truncate">{line.name}</span>
      </span>
    </button>
  );
}

/** Segmented toggle to switch category budget visuals between bars and dials. */
export function BudgetVisualToggle({ value }: { value: BudgetVisual }) {
  const options: { id: BudgetVisual; label: string; icon: typeof AlignLeft }[] = [
    { id: "bars", label: "Bars", icon: AlignLeft },
    { id: "dials", label: "Dials", icon: Gauge },
  ];

  return (
    <div
      role="radiogroup"
      aria-label="Budget limit style"
      className="inline-flex items-center rounded-lg bg-muted p-0.5"
    >
      {options.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={value === id}
          aria-label={label}
          title={label}
          onClick={() => void setMeta("budgetVisual", id)}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground aria-checked:bg-card aria-checked:text-foreground aria-checked:shadow-xs"
        >
          <Icon className="size-3.5" aria-hidden />
          <span className="hidden sm:inline">{label}</span>
        </button>
      ))}
    </div>
  );
}

/** Renders category budget limits as bars or compact dials, with a modal summary of each category's transactions. */
export function BudgetLimitsView({
  lines,
  categories,
  visual,
  showLeft,
  transactions = [],
  accounts = [],
  today,
}: {
  lines: BudgetLine[];
  categories: Category[];
  visual: BudgetVisual;
  showLeft?: boolean;
  transactions?: Transaction[];
  accounts?: { id: string; name: string }[];
  today?: DateString;
}) {
  const [selected, setSelected] = useState<BudgetLine | null>(null);
  const accountName = new Map(accounts.map((a) => [a.id, a.name]));

  const selectedCategory = selected ? categories.find((c) => c.id === selected.categoryId) : undefined;
  const selectedTxs = selected
    ? transactions
        .filter((t) => t.category_id === selected.categoryId && t.type === "expense")
        .sort((a, b) => b.occurred_on.localeCompare(a.occurred_on) || b.created_at.localeCompare(a.created_at))
    : [];

  // Choose grid column count so 1, 2, 3, 4+ dials fill rows cleanly without leaving an orphan blank space.
  const dialGridClass =
    lines.length === 1
      ? "grid grid-cols-1 gap-2"
      : lines.length === 2 || lines.length === 4
        ? "grid grid-cols-2 gap-2"
        : "grid grid-cols-3 gap-2";

  return (
    <>
      {visual === "dials" ? (
        <div className={dialGridClass}>
          {lines.map((line) => (
            <BudgetDialCard
              key={line.categoryId}
              line={line}
              category={categories.find((c) => c.id === line.categoryId)}
              onClick={() => setSelected(line)}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {lines.map((line) => (
            <BudgetBar
              key={line.categoryId}
              line={line}
              showLeft={showLeft}
              category={categories.find((c) => c.id === line.categoryId)}
              onClick={() => setSelected(line)}
            />
          ))}
        </div>
      )}

      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] grid-cols-1 grid-rows-[auto_minmax(0,1fr)_auto] p-4 sm:max-w-md sm:p-6 motion-reduce:animate-none">
          {selected && (
            <>
              <DialogHeader className="pr-8">
                <DialogTitle className="flex items-center gap-2">
                  <CategoryIcon category={selectedCategory ?? { name: selected.name }} size="sm" bare />
                  <span>{selected.name}</span>
                </DialogTitle>
                <DialogDescription>
                  {selected.over
                    ? `${formatPeso(selected.spent)} spent of ${formatPeso(selected.limit)} · Over by ${formatPeso(-selected.remaining)}`
                    : `${formatPeso(selected.spent)} spent of ${formatPeso(selected.limit)} · ${formatPeso(selected.remaining)} left`}
                </DialogDescription>
              </DialogHeader>

              <div className="min-w-0 overflow-y-auto overscroll-contain">
                <div className="mb-3 flex flex-col gap-1.5">
                  <UsageBar
                    percent={selected.limit > 0 ? (selected.spent / selected.limit) * 100 : selected.spent > 0 ? 100 : 0}
                    over={selected.over}
                  />
                  <span className="text-xs text-muted-foreground">
                    {selectedTxs.length} {selectedTxs.length === 1 ? "transaction" : "transactions"} this month
                  </span>
                </div>

                {selectedTxs.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">No expenses in {selected.name} this month.</p>
                ) : (
                  <ul className="flex flex-col gap-0.5">
                    {selectedTxs.map((t) => {
                      const where = accountName.get(t.account_id);
                      const day = today ? formatDay(t.occurred_on, today) : t.occurred_on;
                      return (
                        <li
                          key={t.id}
                          className="-mx-2 flex items-center justify-between gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-muted/50"
                        >
                          <div className="flex min-w-0 flex-col gap-0.5">
                            <span className="truncate text-sm font-medium text-foreground">{t.note || selected.name}</span>
                            <span className="truncate text-xs text-muted-foreground">
                              {day}
                              {where ? ` · ${where}` : ""}
                            </span>
                          </div>
                          <Amount type={t.type} amount={t.amount} className="text-sm" />
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <DialogFooter className="flex-row justify-between gap-2 sm:justify-between">
                <DialogClose asChild>
                  <Button asChild variant="ghost" size="sm">
                    <Link href={`/transactions?category=${selected.categoryId}`}>
                      All in Transactions
                      <ChevronRight className="size-3.5" aria-hidden />
                    </Link>
                  </Button>
                </DialogClose>
                <DialogClose asChild>
                  <Button variant="outline" size="sm">
                    Close
                  </Button>
                </DialogClose>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

/** The plain bar, for the month total. */
export function UsageBar({ percent, over }: { percent: number; over?: boolean }) {
  return (
    <div className="h-2 overflow-hidden rounded-full bg-muted">
      <div
        className={cn("h-full rounded-full", over ? "bg-expense" : "bg-primary")}
        style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
      />
    </div>
  );
}
