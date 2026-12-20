"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Archive, ArchiveRestore, ArrowLeft, CheckCircle2, HandCoins, Pencil, Trash2 } from "lucide-react";
import { amountInputClass, inputClass, labelClass, selectClass, submitClass } from "@/components/form-styles";
import { PageHeader } from "@/components/page-header";
import { ConfirmButton } from "@/components/trackers/confirm-button";
import { ProgressRing } from "@/components/trackers/progress-ring";
import { TrackerForm } from "@/components/trackers/tracker-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { formatDay, type DateString } from "@/lib/dates";
import { daysUntil } from "@/lib/finance/trackers";
import { useOverview, type Overview, type UtangTrackerView } from "@/lib/local/hooks";
import { deleteTrackerEntry, saveTrackerEntry, setTrackerArchived } from "@/lib/local/mutations";
import { formatPeso, toInputValue } from "@/lib/money";
import { cn } from "@/lib/utils";

function UtangPaymentForm({
  tracker,
  overview,
  today,
  onSaved,
}: {
  tracker: UtangTrackerView;
  overview: Overview;
  today: DateString;
  onSaved: () => void;
}) {
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();
  const accounts = overview.accounts.filter((a) => !a.archived);
  const theyOweMe = tracker.direction === "lent";

  function submit(formData: FormData) {
    const get = (key: string) => String(formData.get(key) ?? "");
    startTransition(async () => {
      const result = await saveTrackerEntry({
        trackerId: tracker.id,
        type: theyOweMe ? "settle_in" : "settle_out",
        amount: get("amount"),
        accountId: get("accountId"),
        occurredOn: get("occurredOn"),
        note: get("note"),
      });
      setError(result.error);
      if (!result.error) onSaved();
    });
  }

  return (
    <form action={submit}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="utang-pay-amount" className={cn(labelClass, "mx-auto")}>
            Amount
          </FieldLabel>
          <div className="flex items-center justify-center gap-1">
            <span className="text-3xl font-bold">₱</span>
            <Input
              id="utang-pay-amount"
              name="amount"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0.00"
              defaultValue={tracker.remaining > 0 ? toInputValue(tracker.remaining) : ""}
              autoFocus
              required
              className={cn(amountInputClass, "max-w-48")}
            />
          </div>
          <p className="text-center text-sm text-muted-foreground">
            {formatPeso(tracker.remaining)} remaining
          </p>
        </Field>

        <div className={cn("grid gap-4", tracker.recordInLedger && "sm:grid-cols-2")}>
          {tracker.recordInLedger && (
            <Field>
              <FieldLabel htmlFor="utang-pay-account" className={labelClass}>
                {theyOweMe ? "Into" : "From"}
              </FieldLabel>
              <NativeSelect
                id="utang-pay-account"
                name="accountId"
                defaultValue={accounts[0]?.id}
                className="w-full"
                selectClassName={selectClass}
              >
                {accounts.map((a) => (
                  <NativeSelectOption key={a.id} value={a.id}>
                    {a.name} · {formatPeso(a.balance)}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
          )}
          <Field>
            <FieldLabel htmlFor="utang-pay-date" className={labelClass}>
              Date
            </FieldLabel>
            <Input id="utang-pay-date" name="occurredOn" type="date" defaultValue={today} required className={inputClass} />
          </Field>
        </div>

        <Field>
          <FieldLabel htmlFor="utang-pay-note" className={labelClass}>
            Note (optional)
          </FieldLabel>
          <Input
            id="utang-pay-note"
            name="note"
            maxLength={200}
            placeholder={theyOweMe ? `${tracker.person} paid via GCash` : `Paid ${tracker.person} back`}
            className={inputClass}
          />
        </Field>

        <FieldError>{error}</FieldError>
        <Button type="submit" size="lg" disabled={isPending || (tracker.recordInLedger && accounts.length === 0)} className={submitClass}>
          {isPending ? "Saving…" : "Record payment"}
        </Button>
      </FieldGroup>
    </form>
  );
}

export function UtangTracker({ tracker, today }: { tracker: UtangTrackerView; today: string }) {
  const overview = useOverview();
  const [paying, setPaying] = useState(false);
  const [editing, setEditing] = useState(false);
  const theyOweMe = tracker.direction === "lent";
  const percent = tracker.principal > 0 ? (tracker.paid / tracker.principal) * 100 : 100;
  const days = tracker.target_date ? daysUntil(tracker.target_date, today) : null;
  const accountName = new Map(overview?.accounts.map((a) => [a.id, a.name]));

  return (
    <>
      <PageHeader
        title={tracker.name}
        description={`${theyOweMe ? `${tracker.person} owes you` : `You owe ${tracker.person}`}${tracker.recordInLedger ? "" : " · Tracker-only"}`}
      >
        <Button asChild variant="ghost">
          <Link href="/trackers">
            <ArrowLeft /> All trackers
          </Link>
        </Button>
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="flex flex-col gap-6">
          <Card>
            <CardContent className="flex flex-col gap-5">
              <div className="flex flex-col items-center gap-5 sm:flex-row">
                <ProgressRing percent={percent} size="size-36" />
                <div className="flex flex-1 flex-col items-center gap-2 sm:items-start">
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-xs font-semibold",
                      theyOweMe ? "bg-income/15 text-income" : "bg-expense/15 text-expense",
                    )}
                  >
                    {theyOweMe ? `${tracker.person} owes you` : `You owe ${tracker.person}`}
                  </span>
                  <span className="text-3xl font-bold tabular-nums">
                    {tracker.settled ? "Settled" : formatPeso(tracker.remaining)}
                  </span>
                  <span className="text-muted-foreground tabular-nums">
                    {formatPeso(tracker.paid)} paid of {formatPeso(tracker.principal)}
                  </span>
                  {days !== null && !tracker.settled && (
                    <span className="text-sm text-muted-foreground">
                      {days < 0
                        ? `Was due ${formatDay(tracker.target_date!, today)}`
                        : days === 0
                          ? "Due today"
                          : `Due in ${days} ${days === 1 ? "day" : "days"}`}
                    </span>
                  )}
                  {tracker.settled && (
                    <span className="flex items-center gap-1 font-semibold text-income">
                      <CheckCircle2 className="size-4" /> Fully paid!
                    </span>
                  )}
                </div>
              </div>

              {!tracker.archived && (
                <div className="flex flex-wrap gap-2">
                  <Button size="lg" disabled={tracker.settled} onClick={() => setPaying(true)}>
                    <HandCoins /> {theyOweMe ? "Record payment received" : "Record payment sent"}
                  </Button>
                  <Button variant="outline" size="lg" onClick={() => setEditing(true)}>
                    <Pencil /> Edit
                  </Button>
                  <ConfirmButton
                    label="Archive"
                    icon={<Archive />}
                    title="Archive this utang?"
                    description="It stays in your archived list so you can revisit it anytime."
                    confirm="Archive"
                    action={() => setTrackerArchived(tracker.id, true)}
                  />
                </div>
              )}
              {tracker.archived && (
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    onClick={async () => {
                      const res = await setTrackerArchived(tracker.id, false);
                      if (res.error) toast.error(res.error);
                    }}
                  >
                    <ArchiveRestore /> Restore
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-semibold">Repayments</CardTitle>
              <CardDescription>
                {tracker.recordInLedger ? "Logged to your main balances & transactions." : "Tracked here only — main balances untouched."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {tracker.myEntries.length === 0 ? (
                <p className="text-muted-foreground">No payments logged yet.</p>
              ) : (
                <ul className="divide-y">
                  {tracker.myEntries.map((entry) => (
                    <li key={entry.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="flex min-w-0 flex-col">
                        <span className="truncate font-medium">
                          {entry.note ?? (theyOweMe ? `${tracker.person} paid` : `Paid ${tracker.person}`)}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {formatDay(entry.occurred_on, today)}
                          {entry.account_id && accountName.get(entry.account_id) ? ` · ${accountName.get(entry.account_id)}` : ""}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={cn("font-semibold tabular-nums", theyOweMe ? "text-income" : "text-expense")}>
                          {theyOweMe ? "+" : "−"}
                          {formatPeso(entry.amount)}
                        </span>
                        {!tracker.archived && (
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label="Delete payment"
                            onClick={async () => {
                              const res = await deleteTrackerEntry(entry.id);
                              if (res.error) toast.error(res.error);
                              else toast.success("Payment removed");
                            }}
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={paying} onOpenChange={setPaying}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{theyOweMe ? "Payment received" : "Payment sent"}</DialogTitle>
            <DialogDescription>
              {theyOweMe ? `${tracker.person} paid you back` : `You paid ${tracker.person} back`}
            </DialogDescription>
          </DialogHeader>
          {overview && (
            <UtangPaymentForm
              tracker={tracker}
              overview={overview}
              today={today}
              onSaved={() => {
                setPaying(false);
                toast.success("Payment recorded");
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit utang</DialogTitle>
          </DialogHeader>
          <TrackerForm
            kind="utang"
            initial={tracker}
            onSaved={() => {
              setEditing(false);
              toast.success("Tracker updated");
            }}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
