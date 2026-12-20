"use client";

import { useState, useTransition } from "react";
import { ArrowLeft, Check, Ellipsis, Pencil, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { BillForm } from "@/components/bills/bill-form";
import { CategoryIcon } from "@/components/finance/category-icon";
import { amountInputClass, labelClass, selectClass, submitClass } from "@/components/form-styles";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { formatDate, formatDay, type DateString } from "@/lib/dates";
import { dueLabel, isOneTimeBill, paymentsLeft, scheduleLabel, type BillDue } from "@/lib/finance/bills";
import type { Category } from "@/lib/finance/types";
import type { BillRow } from "@/lib/local/db";
import { payBill, skipBill, undoBillPayment } from "@/lib/local/mutations";
import { formatPeso, toInputValue } from "@/lib/money";
import { cn } from "@/lib/utils";

type Accounts = { id: string; name: string; balance: number; archived: boolean }[];

/** Pay with a different amount or account than the bill's usual. */
export function PayBillDialog({
  due,
  accounts,
  onClose,
}: {
  due: BillDue | null;
  accounts: Accounts;
  onClose: () => void;
}) {
  return (
    <Dialog open={!!due} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto p-4 sm:max-w-sm sm:p-6 motion-reduce:animate-none">
        <DialogHeader className="pr-8">
          <DialogTitle>Pay {due?.bill.name}</DialogTitle>
          <DialogDescription>Logged as an expense on {due ? formatDay(due.dueOn) : ""}.</DialogDescription>
        </DialogHeader>
        {due && <PayForm key={`${due.bill.id}:${due.month}`} due={due} accounts={accounts} onDone={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

function PayForm({ due, accounts, onDone }: { due: BillDue; accounts: Accounts; onDone: () => void }) {
  const active = accounts.filter((a) => !a.archived);
  const [amount, setAmount] = useState(toInputValue(due.bill.amount));
  const [accountId, setAccountId] = useState(
    active.some((a) => a.id === due.bill.account_id) ? due.bill.account_id! : (active[0]?.id ?? ""),
  );
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  return (
    <form
      action={() =>
        startTransition(async () => {
          const result = await payBill(due.bill.id, due.month, { amount, accountId });
          setError(result.error);
          if (!result.error) {
            toast.success(`${due.bill.name} paid`);
            onDone();
          }
        })
      }
    >
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="pay-amount" className={cn(labelClass, "mx-auto")}>
            Amount
          </FieldLabel>
          <div className="flex items-center justify-center gap-1">
            <span className="text-3xl font-bold text-expense">−₱</span>
            <Input
              id="pay-amount"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className={cn(amountInputClass, "max-w-48")}
            />
          </div>
        </Field>
        <Field>
          <FieldLabel htmlFor="pay-account" className={labelClass}>
            Paid from
          </FieldLabel>
          <NativeSelect
            id="pay-account"
            value={accountId}
            onChange={(e) => setAccountId(e.target.value)}
            className="w-full"
            selectClassName={selectClass}
          >
            {active.map((a) => (
              <NativeSelectOption key={a.id} value={a.id}>
                {a.name} · {formatPeso(a.balance)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <FieldError>{error}</FieldError>
        <Button type="submit" size="lg" disabled={isPending} className={submitClass}>
          {isPending ? "Saving…" : "Mark paid"}
        </Button>
      </FieldGroup>
    </form>
  );
}

/** Overview modal for a bill from the homepage card: inspect details, pay/skip, or tap the pencil to edit inline. */
export function BillOverviewDialog({
  due,
  billRow,
  categories,
  accounts,
  today,
  onPay,
  onClose,
}: {
  due: BillDue | null;
  billRow?: BillRow;
  categories: Category[];
  accounts: Accounts;
  today: DateString;
  onPay: (due: BillDue) => void;
  onClose: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setEditing(false);
      onClose();
    }
  };

  const category = due ? categories.find((c) => c.id === due.bill.category_id) : undefined;
  const account = due?.bill.account_id ? accounts.find((a) => a.id === due.bill.account_id) : undefined;
  const left = due ? paymentsLeft(due.bill, due.month, false) : null;
  const schedule = due
    ? isOneTimeBill(due.bill)
      ? "One-time"
      : `${scheduleLabel(due.bill.due_day)}${left !== null ? ` · ${left} ${left === 1 ? "payment" : "payments"} left` : ""}`
    : "";

  return (
    <Dialog open={!!due} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto p-4 sm:max-w-md sm:p-6 motion-reduce:animate-none">
        {due &&
          (editing && billRow ? (
            <>
              <DialogHeader className="pr-8">
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="-ml-2 size-8"
                    aria-label="Back to bill overview"
                    onClick={() => setEditing(false)}
                  >
                    <ArrowLeft className="size-4" />
                  </Button>
                  <DialogTitle>Edit {due.bill.name}</DialogTitle>
                </div>
              </DialogHeader>
              <BillForm
                key={billRow.id}
                initial={billRow}
                categories={categories}
                accounts={accounts}
                today={today}
                onSaved={() => {
                  setEditing(false);
                  onClose();
                  toast.success("Bill updated");
                }}
              />
            </>
          ) : (
            <>
              <DialogHeader className="pr-8">
                <div className="flex items-center justify-between gap-2">
                  <DialogTitle className="flex min-w-0 items-center gap-2">
                    <CategoryIcon category={category ?? { name: due.bill.name }} size="sm" bare />
                    <span className="truncate">{due.bill.name}</span>
                  </DialogTitle>
                  {billRow && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-9 shrink-0 text-muted-foreground hover:text-foreground"
                      aria-label={`Edit ${due.bill.name}`}
                      title="Edit bill"
                      onClick={() => setEditing(true)}
                    >
                      <Pencil className="size-4" aria-hidden />
                    </Button>
                  )}
                </div>
                <DialogDescription className={STATUS_CLASS[due.status]}>
                  {dueLabel(due)} · <time dateTime={due.dueOn}>{formatDate(due.dueOn)}</time>
                </DialogDescription>
              </DialogHeader>

              <div className="text-2xl font-bold tabular-nums">{formatPeso(due.bill.amount)}</div>

              <dl className="divide-y border-t text-sm">
                <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 py-2">
                  <dt className="text-muted-foreground">Schedule</dt>
                  <dd className="text-right font-medium">{schedule}</dd>
                </div>
                {category && (
                  <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 py-2">
                    <dt className="text-muted-foreground">Category</dt>
                    <dd className="text-right font-medium">{category.name}</dd>
                  </div>
                )}
                <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 py-2">
                  <dt className="text-muted-foreground">Paid from</dt>
                  <dd className="text-right font-medium">{account?.name ?? "Pick when paying"}</dd>
                </div>
              </dl>

              <DialogFooter className="flex-row justify-between gap-2 sm:justify-between">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isPending}
                  onClick={() =>
                    startTransition(async () => {
                      const res = await skipBill(due.bill.id, due.month);
                      if (res.error) toast.error(res.error);
                      else {
                        toast.success(`${due.bill.name} skipped`);
                        onClose();
                      }
                    })
                  }
                >
                  Skip this month
                </Button>
                <Button
                  type="button"
                  disabled={isPending}
                  onClick={() => {
                    onClose();
                    onPay(due);
                  }}
                >
                  <Check aria-hidden />
                  {due.status === "upcoming" ? "Pay now" : "Mark paid"}
                </Button>
              </DialogFooter>
            </>
          ))}
      </DialogContent>
    </Dialog>
  );
}

const STATUS_CLASS: Record<BillDue["status"], string> = {
  overdue: "text-expense font-semibold",
  due: "text-expense font-semibold",
  upcoming: "text-muted-foreground",
  paid: "text-income",
  skipped: "text-muted-foreground",
};

/** One bill for one month: icon, name, when, amount, and the one-tap Paid button once it's due. */
export function BillDueRow({
  due,
  category,
  today,
  onPayDifferently,
  onInspect,
  hideMenu = false,
}: {
  due: BillDue;
  category?: Category;
  today: DateString;
  onPayDifferently: (due: BillDue) => void;
  onInspect?: (due: BillDue) => void;
  hideMenu?: boolean;
}) {
  const [isPending, startTransition] = useTransition();
  const settled = due.status === "paid" || due.status === "skipped";
  const run = (action: () => Promise<{ error?: string }>, done: string) =>
    startTransition(async () => {
      const result = await action();
      if (result.error) toast.error(result.error);
      else toast.success(done);
    });

  const info = (
    <>
      <CategoryIcon category={category ?? { name: due.bill.name }} bare />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-[14.5px] font-medium leading-snug text-foreground">{due.bill.name}</span>
        <span className={cn("truncate text-xs", STATUS_CLASS[due.status])}>
          {dueLabel(due)}
          {due.status === "upcoming" && ` · ${formatDay(due.dueOn, today)}`}
        </span>
      </span>
      <span className={cn("text-[14.5px] font-semibold tabular-nums", settled && "line-through decoration-1")}>
        {formatPeso(due.bill.amount, { whole: true })}
      </span>
    </>
  );

  return (
    <li className={cn("-mx-2 flex items-center gap-2 rounded-lg transition-colors hover:bg-muted/50", settled && "opacity-65")}>
      {onInspect ? (
        <button
          type="button"
          onClick={() => onInspect(due)}
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-lg px-2 py-2.5 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
        >
          {info}
        </button>
      ) : (
        <div className="flex min-w-0 flex-1 items-center gap-3 px-2 py-2.5">{info}</div>
      )}

      {due.status === "due" || due.status === "overdue" ? (
        <Button
          size="sm"
          className="mr-2 shrink-0"
          disabled={isPending}
          onClick={() => run(() => payBill(due.bill.id, due.month), `${due.bill.name} paid`)}
        >
          <Check /> Paid
        </Button>
      ) : settled ? (
        <Button
          size="icon"
          variant="ghost"
          className="mr-1 shrink-0"
          aria-label={`Undo ${due.bill.name}`}
          title="Undo"
          disabled={isPending}
          onClick={() => run(() => undoBillPayment(due.payment!.id), "Undone")}
        >
          <Undo2 />
        </Button>
      ) : null}

      {!settled && !hideMenu && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="icon" variant="ghost" className="mr-1 shrink-0" aria-label={`More for ${due.bill.name}`} disabled={isPending}>
              <Ellipsis />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => onPayDifferently(due)}>
              {due.status === "upcoming" ? "Pay now" : "Pay a different amount"}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => run(() => skipBill(due.bill.id, due.month), `${due.bill.name} skipped`)}>
              Skip this month
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </li>
  );
}
