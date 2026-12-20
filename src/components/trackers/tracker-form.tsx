"use client";

import { useState, useTransition } from "react";
import { ArrowLeftRight, ChevronRight, Goal, HandCoins } from "lucide-react";
import { inputClass, labelClass, submitClass } from "@/components/form-styles";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { TrackerKind, UtangDirection } from "@/lib/finance/types";
import { saveTracker } from "@/lib/local/mutations";
import { toInputValue } from "@/lib/money";

const KINDS: { kind: TrackerKind; icon: typeof Goal; title: string; description: string }[] = [
  {
    kind: "split",
    icon: HandCoins,
    title: "Settling up after an event",
    description: "A night out, a trip, a group gift. Split the bills and see who owes what.",
  },
  {
    kind: "utang",
    icon: ArrowLeftRight,
    title: "Tracking utang (lent or borrowed)",
    description: "Money someone owes you or you owe someone. Log repayments until it's settled.",
  },
  {
    kind: "goal",
    icon: Goal,
    title: "Saving up for something",
    description: "A trip, a new phone. Set a target and save toward it, with a friend if you like.",
  },
];

/** The first question for a new tracker. */
export function TrackerKindPicker({ onPick }: { onPick: (kind: TrackerKind) => void }) {
  return (
    <div className="flex flex-col gap-2">
      {KINDS.map(({ kind, icon: Icon, title, description }) => (
        <button
          key={kind}
          type="button"
          onClick={() => onPick(kind)}
          className="flex items-center gap-3 rounded-xl border p-4 text-left transition-colors hover:bg-accent"
        >
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
            <Icon className="size-5" />
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="font-semibold">{title}</span>
            <span className="text-sm text-muted-foreground">{description}</span>
          </span>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
        </button>
      ))}
    </div>
  );
}

/** Create or edit a tracker (goal, split, or utang). */
export function TrackerForm({
  kind = "goal",
  initial,
  onSaved,
}: {
  kind?: TrackerKind;
  initial?: {
    id: string;
    name: string;
    target_amount: number | null;
    target_date: string | null;
    record_in_ledger?: boolean;
    utang_direction?: UtangDirection | null;
    utang_person?: string | null;
  };
  onSaved: (id: string) => void;
}) {
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();
  const [direction, setDirection] = useState<UtangDirection>(initial?.utang_direction ?? "lent");
  const [recordInLedger, setRecordInLedger] = useState<boolean>(initial?.record_in_ledger ?? true);

  const isSplit = kind === "split";
  const isUtang = kind === "utang";

  function submit(formData: FormData) {
    const get = (key: string) => String(formData.get(key) ?? "");
    startTransition(async () => {
      const result = await saveTracker({
        id: initial?.id,
        kind,
        name: get("name"),
        target: get("target"),
        targetDate: get("targetDate"),
        recordInLedger,
        utangDirection: isUtang ? direction : undefined,
        utangPerson: isUtang ? get("utangPerson") : undefined,
      });
      setError(result.error);
      if (!result.error && result.id) onSaved(result.id);
    });
  }

  return (
    <form action={submit}>
      <FieldGroup>
        {isUtang && (
          <Field>
            <FieldLabel className={labelClass}>Type</FieldLabel>
            <div role="radiogroup" aria-label="Utang direction" className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
              {[
                { value: "lent" as const, label: "Someone owes me" },
                { value: "borrowed" as const, label: "I owe someone" },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={direction === opt.value}
                  onClick={() => setDirection(opt.value)}
                  className="rounded-lg px-2 py-2 text-sm font-semibold text-muted-foreground transition-colors aria-checked:bg-card aria-checked:text-foreground aria-checked:shadow-sm"
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </Field>
        )}

        {isUtang && (
          <Field>
            <FieldLabel htmlFor="utang-person" className={labelClass}>
              {direction === "lent" ? "Who owes you?" : "Who do you owe?"}
            </FieldLabel>
            <Input
              id="utang-person"
              name="utangPerson"
              placeholder="e.g. Marco"
              defaultValue={initial?.utang_person ?? ""}
              maxLength={60}
              required
              autoFocus
              className={inputClass}
            />
          </Field>
        )}

        <Field>
          <FieldLabel htmlFor="tracker-name" className={labelClass}>
            {isSplit ? "Event" : isUtang ? "What it's for" : "Name"}
          </FieldLabel>
          <Input
            id="tracker-name"
            name="name"
            placeholder={
              isSplit ? "e.g. Boracay trip, Friday dinners" : isUtang ? "e.g. Emergency cash, Lunch" : "e.g. Baguio trip"
            }
            defaultValue={initial?.name}
            maxLength={60}
            required
            autoFocus={!isUtang}
            className={inputClass}
          />
        </Field>

        {isSplit ? (
          <Field>
            <FieldLabel htmlFor="tracker-date" className={labelClass}>
              When (optional)
            </FieldLabel>
            <Input id="tracker-date" name="targetDate" type="date" defaultValue={initial?.target_date ?? ""} className={inputClass} />
            <FieldDescription>You&apos;ll add the people and bills next. Invite friends or track names locally.</FieldDescription>
          </Field>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="tracker-target" className={labelClass}>
                {isUtang ? "Amount" : "Target"}
              </FieldLabel>
              <span className="relative">
                <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground">₱</span>
                <Input
                  id="tracker-target"
                  name="target"
                  inputMode="decimal"
                  placeholder={isUtang ? "1500" : "20000"}
                  defaultValue={initial?.target_amount ? toInputValue(initial.target_amount) : ""}
                  required
                  className={`${inputClass} pl-7`}
                />
              </span>
            </Field>
            <Field>
              <FieldLabel htmlFor="tracker-date" className={labelClass}>
                {isUtang ? "Due by (optional)" : "By (optional)"}
              </FieldLabel>
              <Input id="tracker-date" name="targetDate" type="date" defaultValue={initial?.target_date ?? ""} className={inputClass} />
            </Field>
          </div>
        )}

        <label className="flex cursor-pointer items-start gap-3 rounded-xl border bg-secondary/40 p-3 text-sm">
          <input
            type="checkbox"
            checked={recordInLedger}
            onChange={(e) => setRecordInLedger(e.target.checked)}
            className="mt-0.5 size-4 accent-primary"
          />
          <span className="flex flex-col gap-0.5">
            <span className="font-medium">Record in my main balances &amp; transactions</span>
            <span className="text-xs text-muted-foreground">
              When off, entries stay inside this tracker and won&apos;t change your account balances or spending.
            </span>
          </span>
        </label>

        <FieldError>{error}</FieldError>
        <Button type="submit" size="lg" disabled={isPending} className={submitClass}>
          {isPending ? "Saving…" : initial ? "Save changes" : "Create tracker"}
        </Button>
      </FieldGroup>
    </form>
  );
}
