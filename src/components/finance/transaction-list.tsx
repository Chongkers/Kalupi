import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeftRight, HandCoins, Pencil, PiggyBank, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ConfirmButton } from "@/components/trackers/confirm-button";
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
import { deleteTransaction } from "@/lib/local/mutations";
import { formatPeso } from "@/lib/money";
import { cn } from "@/lib/utils";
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
  /** Flush inside a parent card (no nested border/card chrome). */
  flush?: boolean;
  /** Show inline edit pencil button on each row (true on full /transactions, false on dashboard preview). */
  showRowEdit?: boolean;
  /** Show a subtle daily net readout on each day group header. */
  showDailyNet?: boolean;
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

function dayNet(items: Transaction[]): number | null {
  let net = 0;
  let counted = false;
  for (const t of items) {
    if (t.type === "income") {
      net += t.amount;
      counted = true;
    } else if (t.type === "expense") {
      net -= t.amount;
      counted = true;
    }
  }
  return counted ? net : null;
}

export function TransactionList({
  transactions,
  accounts,
  categories,
  today,
  grouped = true,
  flush = false,
  showRowEdit = true,
  showDailyNet = false,
}: TransactionListProps) {
  const accountName = new Map(accounts.map((a) => [a.id, a.name]));
  const categoryById = new Map(categories.map((c) => [c.id, c]));

  const row = (t: Transaction) => {
    const categoryRow = t.category_id ? categoryById.get(t.category_id) : undefined;
    const category = categoryRow?.name;
    const typeLabel = typeLabels[t.type];
    const Icon = t.type === "transfer" ? ArrowLeftRight : t.type === "settle_in" || t.type === "settle_out" ? HandCoins : PiggyBank;
    const marker = categoryRow ? (
      <CategoryIcon category={categoryRow} bare={flush} />
    ) : (
      <span
        className={cn(
          "flex shrink-0 items-center justify-center text-primary",
          flush ? "size-7" : "size-9 rounded-[10px] bg-secondary",
        )}
      >
        <Icon className={flush ? "size-5" : "size-[18px]"} aria-hidden />
      </span>
    );
    const title = t.note || category || typeLabel;
    const account = accountName.get(t.account_id);
    const destination = t.to_account_id ? accountName.get(t.to_account_id) : undefined;
    const transfer = t.type === "transfer";
    const where = transfer ? [account, destination].filter(Boolean).join(" → ") : account;
    const detailParts = [t.note ? category : null, where].filter(Boolean);
    const editHref = `/transactions/edit?id=${t.id}`;
    const fields = [
      { label: "Date", value: <time dateTime={t.occurred_on}>{formatDate(t.occurred_on)}</time> },
      ...(category ? [{ label: "Category", value: category }] : []),
      { label: transfer ? "From" : "Account", value: account ?? "Unavailable" },
      ...(transfer ? [{ label: "To", value: destination ?? "Unavailable" }] : []),
    ];

    return (
      <li
        key={t.id}
        className={cn(
          "flex items-center transition-colors",
          flush ? "-mx-2 rounded-lg hover:bg-muted/50" : "pr-1 hover:bg-accent/50",
        )}
      >
        <Dialog>
          <DialogTrigger asChild>
            <button
              type="button"
              className={cn(
                "flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                flush ? "rounded-lg px-2 py-2.5" : "px-2.5 py-3 sm:pl-4",
              )}
            >
              {marker}
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate text-[14.5px] font-medium leading-snug text-foreground">{title}</span>
                {(detailParts.length > 0 || !grouped) && (
                  <span className="truncate text-xs text-muted-foreground">
                    {!grouped && <time dateTime={t.occurred_on}>{formatDay(t.occurred_on, today)}</time>}
                    {!grouped && detailParts.length > 0 ? " · " : ""}
                    {detailParts.join(" · ")}
                  </span>
                )}
              </span>
              <Amount type={t.type} amount={t.amount} className="text-[14.5px]" />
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
            <DialogFooter className="flex-row justify-between gap-2 sm:justify-between">
              <ConfirmButton
                label="Delete"
                icon={<Trash2 />}
                title="Delete this entry?"
                description="Your account balance and monthly totals will update."
                confirm="Delete"
                destructive
                action={async () => {
                  const res = await deleteTransaction(t.id);
                  if (!res.error) toast.success("Entry deleted");
                  return res;
                }}
              />
              <DialogClose asChild>
                <Button asChild variant="outline" className="min-h-10">
                  <Link href={editHref}>
                    <Pencil aria-hidden />
                    Edit entry
                  </Link>
                </Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        {showRowEdit && (
          <Button asChild size="icon" variant="ghost" className="size-10 text-muted-foreground print:hidden">
            <Link href={editHref} aria-label={`Edit ${title}`} title={`Edit ${title}`}>
              <Pencil className="size-4" aria-hidden />
            </Link>
          </Button>
        )}
      </li>
    );
  };

  if (!grouped) {
    return (
      <ul className={flush ? "flex flex-col gap-0.5" : "divide-y overflow-hidden rounded-xl border bg-card"}>
        {transactions.map(row)}
      </ul>
    );
  }

  return (
    <div className={cn("flex flex-col", flush ? "gap-4" : "gap-4")}>
      {groupByDay(transactions).map((group) => {
        const net = showDailyNet ? dayNet(group.items) : null;
        return (
          <section key={group.date} className={cn("flex flex-col", flush ? "gap-1" : "gap-2")}>
            <div className={cn("flex items-baseline justify-between gap-2", flush ? "px-0.5 pb-0.5" : "px-1")}>
              <h3 className="text-xs font-medium tracking-wide text-muted-foreground">
                <time dateTime={group.date}>{formatDay(group.date, today)}</time>
              </h3>
              {net !== null && (
                <span className="text-xs font-medium tabular-nums text-muted-foreground/80">
                  {net >= 0 ? `+${formatPeso(net, { whole: true })}` : `−${formatPeso(-net, { whole: true })}`}
                </span>
              )}
            </div>
            <ul className={flush ? "flex flex-col gap-0.5" : "divide-y overflow-hidden rounded-xl border bg-card"}>
              {group.items.map(row)}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

export function RecentTransactionList({
  transactions,
  ...props
}: Omit<TransactionListProps, "grouped" | "flush" | "showRowEdit" | "showDailyNet">) {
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
      const availableRows = Math.floor((entry.contentRect.height - 28) / rowHeight);
      setVisibleRows(Math.max(recentPreviewRows, availableRows));
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      className="grow lg:[--recent-row-height:3.5rem] lg:[contain:size]"
      // Only the baseline rows size the column. Extra rows use space the layout already provides.
      style={{ containIntrinsicBlockSize: `calc(${previewRows} * var(--recent-row-height) + 1.75rem)` }}
    >
      <TransactionList
        {...props}
        transactions={transactions.slice(0, visibleRows)}
        grouped
        flush
        showRowEdit={false}
        showDailyNet
      />
    </div>
  );
}
