import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeftRight, HandCoins, Pencil, PiggyBank } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { formatDate, formatDay, type DateString } from "@/lib/dates";
import { groupByDay } from "@/lib/finance/list";
import type { Transaction, TransactionType } from "@/lib/finance/types";
import { Amount } from "./amount";
import { CategoryIcon } from "./category-icon";

type Named = { id: string; name: string };
type CategoryLike = Named & { kind?: "income" | "expense"; icon?: string | null; color?: string | null };
type TransactionListProps = {
  transactions: Transaction[];
  accounts: Named[];
  categories: CategoryLike[];
  today: DateString;
  grouped?: boolean;
};

const recentPreviewRows = 5;

const typeLabels: Record<TransactionType, string> = {
  income: "Income",
  expense: "Expense",
  transfer: "Transfer",
  contribution: "Added to a tracker",
  withdrawal: "Withdrew from a tracker",
  settle_in: "Paid back to you",
  settle_out: "You paid someone back",
};

export function TransactionList({
  transactions,
  accounts,
  categories,
  today,
  grouped = true,
}: TransactionListProps) {
  const accountName = new Map(accounts.map((a) => [a.id, a.name]));
  const categoryById = new Map(categories.map((c) => [c.id, c]));

  const row = (t: Transaction) => {
    const categoryRow = t.category_id ? categoryById.get(t.category_id) : undefined;
    const category = categoryRow?.name;
    const typeLabel = typeLabels[t.type];
    const Icon = t.type === "transfer" ? ArrowLeftRight : t.type === "settle_in" || t.type === "settle_out" ? HandCoins : PiggyBank;
    const marker = categoryRow ? (
      <CategoryIcon category={categoryRow} />
    ) : (
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
        <Icon className="size-5" aria-hidden />
      </span>
    );
    const title = t.note || category || typeLabel;
    const account = accountName.get(t.account_id);
    const destination = t.to_account_id ? accountName.get(t.to_account_id) : undefined;
    const transfer = t.type === "transfer";
    const where = transfer ? [account, destination].filter(Boolean).join(" → ") : account;
    const details = [grouped ? null : formatDay(t.occurred_on, today), t.note ? category : null, where]
      .filter(Boolean)
      .join(" · ");
    const editHref = `/transactions/edit?id=${t.id}`;
    const fields = [
      { label: "Date", value: <time dateTime={t.occurred_on}>{formatDate(t.occurred_on)}</time> },
      ...(category ? [{ label: "Category", value: category }] : []),
      { label: transfer ? "From" : "Account", value: account ?? "Unavailable" },
      ...(transfer ? [{ label: "To", value: destination ?? "Unavailable" }] : []),
    ];

    return (
      <li key={t.id} className="flex items-center pr-1">
        <Dialog>
          <DialogTrigger asChild>
            <button
              type="button"
              className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 px-2.5 py-3 text-left transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:gap-3 sm:pl-4"
            >
              {marker}
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-medium">{title}</span>
                {details && <span className="truncate text-sm text-muted-foreground">{details}</span>}
              </span>
              <Amount type={t.type} amount={t.amount} />
            </button>
          </DialogTrigger>
          <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto motion-reduce:animate-none">
            <DialogHeader className="pr-8">
              <DialogTitle>Transaction details</DialogTitle>
              <DialogDescription>{typeLabel}</DialogDescription>
            </DialogHeader>
            <div className="flex items-center gap-3">
              {marker}
              <Amount type={t.type} amount={t.amount} className="min-w-0 text-2xl whitespace-normal wrap-anywhere" />
            </div>
            <dl className="divide-y border-t">
              {fields.map(({ label, value }) => (
                <div key={label} className="grid grid-cols-[6rem_minmax(0,1fr)] gap-3 py-2">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="text-right font-medium wrap-anywhere">{value}</dd>
                </div>
              ))}
              {t.note && (
                <div className="space-y-1 py-2">
                  <dt className="text-muted-foreground">Note</dt>
                  <dd className="whitespace-pre-wrap wrap-anywhere">{t.note}</dd>
                </div>
              )}
            </dl>
            <DialogFooter>
              <DialogClose asChild>
                <Button asChild variant="outline" className="min-h-11">
                  <Link href={editHref}>
                    <Pencil aria-hidden />
                    Edit entry
                  </Link>
                </Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        <Button asChild size="icon" variant="ghost" className="size-11 text-muted-foreground print:hidden">
          <Link href={editHref} aria-label={`Edit ${title}`}>
            <Pencil aria-hidden />
          </Link>
        </Button>
      </li>
    );
  };

  if (!grouped) {
    return <ul className="divide-y overflow-hidden rounded-xl border bg-card">{transactions.map(row)}</ul>;
  }

  return (
    <div className="flex flex-col gap-4">
      {groupByDay(transactions).map((group) => (
        <section key={group.date} className="flex flex-col gap-2">
          <h2 className="px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {formatDay(group.date, today)}
          </h2>
          <ul className="divide-y overflow-hidden rounded-xl border bg-card">{group.items.map(row)}</ul>
        </section>
      ))}
    </div>
  );
}

export function RecentTransactionList({ transactions, ...props }: Omit<TransactionListProps, "grouped">) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [visibleRows, setVisibleRows] = useState(recentPreviewRows);
  const previewRows = Math.min(recentPreviewRows, transactions.length);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver(([entry]) => {
      if (!entry?.contentRect.height) return;
      if (getComputedStyle(container).contain !== "size") {
        setVisibleRows(recentPreviewRows);
        return;
      }

      const rowHeight = container.querySelector("li")?.getBoundingClientRect().height;
      if (!rowHeight) return;
      const availableRows = Math.floor((entry.contentRect.height - 2) / rowHeight);
      setVisibleRows(Math.max(recentPreviewRows, availableRows));
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      className="grow lg:[--recent-row-height:calc(4rem+1px)] lg:[contain:size] lg:[&>ul>li]:h-(--recent-row-height)"
      // Only the baseline rows size the column. Extra rows use space the layout already provides.
      style={{ containIntrinsicBlockSize: `calc(${previewRows} * var(--recent-row-height) + 2px)` }}
    >
      <TransactionList {...props} transactions={transactions.slice(0, visibleRows)} grouped={false} />
    </div>
  );
}
