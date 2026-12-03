"use client";

import { useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Plus, TriangleAlert, Zap } from "lucide-react";
import { amountInputClass, labelClass, selectClass, submitClass } from "@/components/form-styles";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import { guardrailWarnings } from "@/lib/finance/guardrail";
import type { PresetRow } from "@/lib/local/db";
import { useTrackers, type Overview } from "@/lib/local/hooks";
import { logPreset } from "@/lib/local/mutations";
import { formatPeso, parsePeso, toInputValue } from "@/lib/money";
import { cn } from "@/lib/utils";
import { CategoryIcon } from "./category-icon";
import { PresetForm } from "./preset-form";

/** The confirm sheet: amount and account can change; it's logged for today. */
function LogPreset({ preset, overview, onDone }: { preset: PresetRow; overview: Overview; onDone: () => void }) {
  const accounts = overview.accounts.filter((a) => !a.archived);
  const [amount, setAmount] = useState(toInputValue(preset.amount));
  const [accountId, setAccountId] = useState(
    accounts.some((a) => a.id === preset.account_id) ? preset.account_id! : (accounts[0]?.id ?? ""),
  );
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  const cents = parsePeso(amount);
  const warnings =
    preset.type === "expense" && cents && preset.category_id
      ? guardrailWarnings({ amount: cents, categoryId: preset.category_id, budget: overview.budget, available: overview.available })
      : [];

  return (
    <form
      action={() =>
        startTransition(async () => {
          const result = await logPreset(preset.id, amount, accountId);
          setError(result.error);
          if (!result.error) {
            toast.success(`Logged ${preset.name}`);
            onDone();
          }
        })
      }
    >
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="quick-amount" className={cn(labelClass, "mx-auto")}>
            Amount
          </FieldLabel>
          <div className="flex items-center justify-center gap-1">
            <span className={cn("text-3xl font-bold", preset.type === "expense" && "text-expense", preset.type === "income" && "text-income")}>
              {preset.type === "expense" ? "−₱" : preset.type === "income" ? "+₱" : "₱"}
            </span>
            <Input
              id="quick-amount"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className={cn(amountInputClass, "max-w-48")}
            />
          </div>
        </Field>
        <Field>
          <FieldLabel htmlFor="quick-account" className={labelClass}>
            {preset.type === "income" ? "Into" : "From"}
          </FieldLabel>
          <NativeSelect
            id="quick-account"
            value={accountId}
            onChange={(e) => setAccountId(e.target.value)}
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
        {warnings.length > 0 && (
          <ul className="flex flex-col gap-1 rounded-xl bg-expense/10 p-3 text-sm text-expense">
            {warnings.map((w) => (
              <li key={w} className="flex gap-2">
                <TriangleAlert className="mt-0.5 size-4 shrink-0" /> {w}
              </li>
            ))}
          </ul>
        )}
        <FieldError>{error}</FieldError>
        <Button
          type="submit"
          size="lg"
          variant={warnings.length > 0 ? "destructive" : "default"}
          disabled={isPending}
          className={submitClass}
        >
          {isPending ? "Saving…" : warnings.length > 0 ? "Log anyway" : "Log it"}
        </Button>
      </FieldGroup>
    </form>
  );
}

const MAX_ROWS = 2;

/** The new-preset sheet behind the + button; trackers load only when it opens. */
function NewPreset({ overview, onDone }: { overview: Overview; onDone: () => void }) {
  const trackers = useTrackers();
  if (!trackers) return <Skeleton className="h-64 w-full" />;
  return (
    <PresetForm
      categories={overview.categories}
      accounts={overview.accounts}
      trackers={trackers.trackers.filter((t) => !t.archived && t.kind === "goal")}
      onSaved={onDone}
    />
  );
}

/** Dashboard preset chips: tap one, confirm, done (roadmap Phase 8). Shows up to two rows before offering the preset picker. */
export function QuickAdd({ overview }: { overview: Overview }) {
  const openerRef = useRef<HTMLButtonElement>(null);
  const pickerTriggerRef = useRef<HTMLButtonElement>(null);
  const newPresetRef = useRef<HTMLButtonElement>(null);
  const returnToPresetRef = useRef<string>(null);
  const [open, setOpen] = useState<PresetRow | null>(null);
  const [adding, setAdding] = useState(false);
  const [picking, setPicking] = useState(false);
  // In the order picked in Settings → Presets
  const presets = overview.presets.filter((p) => !p.archived_at);
  const categoryById = new Map(overview.categories.map((c) => [c.id, c]));

  // How many chips fit in MAX_ROWS rows with the + after them, measured before paint
  const listRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  // A count measured for other chips or another width doesn't apply: start over with all of them
  const measureKey = `${width}|${presets.map((p) => `${p.id}:${p.name}:${p.amount}`).join()}`;
  const [shown, setShown] = useState({ key: "", count: Infinity });
  const visible = presets.slice(0, shown.key === measureKey ? shown.count : Infinity);
  const hidden = presets.length - visible.length;

  function closePreset() {
    returnToPresetRef.current = null;
    setOpen(null);
    setPicking(false);
  }

  function presetContent(preset: PresetRow) {
    return (
      <>
        <CategoryIcon
          category={categoryById.get(preset.category_id ?? "") ?? { name: preset.type === "contribution" ? "savings" : preset.name }}
          size="xs"
          className="shrink-0 rounded-full"
        />
        <span className="min-w-0 truncate">{preset.name}</span>
        <span className={cn(
          "shrink-0 tabular-nums",
          preset.type === "expense" ? "text-expense" : preset.type === "income" ? "text-income" : "text-muted-foreground",
        )}>
          {formatPeso(preset.amount, { whole: true })}
        </span>
      </>
    );
  }

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(list);
    return () => observer.disconnect();
  }, []);

  // Drop chips from the end until the + sits within MAX_ROWS rows
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const items = [...list.children] as HTMLElement[];
    // Everything is centred in its row, so each row has one centre line
    const centre = (el: HTMLElement) => Math.round(el.offsetTop + el.offsetHeight / 2);
    const rows = [...new Set(items.map(centre))].sort((a, b) => a - b);
    if (rows.length <= MAX_ROWS) return;
    const fit = items.filter((el) => centre(el) <= rows[MAX_ROWS - 1]).length;
    setShown({ key: measureKey, count: Math.max(0, Math.min(visible.length - 1, fit - 1)) });
  }, [measureKey, visible.length]);

  return (
    <>
      <Dialog open={picking || !!open} onOpenChange={(isOpen) => !isOpen && closePreset()}>
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              <Zap className="size-3.5 text-primary" /> Quick add
            </span>
            {hidden > 0 ? (
              <DialogTrigger asChild>
                <button
                  type="button"
                  ref={pickerTriggerRef}
                  onClick={(event) => {
                    openerRef.current = event.currentTarget;
                    setPicking(true);
                  }}
                  className="min-h-8 text-sm font-medium whitespace-nowrap text-primary underline underline-offset-4"
                >
                  All {presets.length} presets
                </button>
              </DialogTrigger>
            ) : presets.length > 0 && (
              <Link href="/settings/presets" className="text-sm font-medium whitespace-nowrap text-primary underline underline-offset-4">
                Edit
              </Link>
            )}
          </div>

          <div ref={listRef} className="relative flex flex-wrap items-center gap-2">
            {visible.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-haspopup="dialog"
                onClick={(event) => {
                  openerRef.current = event.currentTarget;
                  setOpen(p);
                }}
                className="flex h-8 max-w-full items-center gap-2 rounded-full border bg-card pr-3 pl-1 text-sm font-medium whitespace-nowrap transition-colors hover:bg-accent active:scale-95"
              >
                {presetContent(p)}
              </button>
            ))}
            <button
              type="button"
              ref={newPresetRef}
              aria-haspopup="dialog"
              onClick={() => setAdding(true)}
              aria-label="New preset"
              title="New preset"
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform hover:bg-primary/90 active:scale-95"
            >
              <Plus className="size-4" />
            </button>
            {presets.length === 0 && <span className="text-sm text-muted-foreground">Add presets for things you log often</span>}
          </div>
        </div>

        <DialogContent
          className="max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)] sm:max-w-sm"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            const opener = openerRef.current;
            (opener?.isConnected ? opener : pickerTriggerRef.current ?? newPresetRef.current)?.focus();
            openerRef.current = null;
          }}
        >
          <DialogHeader className="pr-8">
            <DialogTitle tabIndex={-1} ref={(title) => {
              if (open) title?.focus();
            }}>{open?.name ?? "All presets"}</DialogTitle>
            <DialogDescription>
              {open ? "Logged for today. Change the amount if it’s different this time." : "Choose a preset to log it for today."}
            </DialogDescription>
          </DialogHeader>
          <div className="min-h-0 overflow-y-auto overscroll-contain p-1">
            {open ? (
              <>
                {picking && (
                  <Button type="button" variant="ghost" size="sm" className="mb-2" onClick={() => {
                    returnToPresetRef.current = open.id;
                    setOpen(null);
                  }}>
                    Back to presets
                  </Button>
                )}
                <LogPreset key={open.id} preset={open} overview={overview} onDone={closePreset} />
              </>
            ) : (
              <div className="grid gap-1">
                {presets.map(preset => (
                  <button
                    key={preset.id}
                    type="button"
                    className="flex min-h-11 min-w-0 items-center gap-2 rounded-lg bg-muted/50 px-2 text-left text-sm hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring [&>span:last-child]:ml-auto"
                    ref={(button) => {
                      if (button && returnToPresetRef.current === preset.id) {
                        returnToPresetRef.current = null;
                        button.focus();
                      }
                    }}
                    onClick={() => setOpen(preset)}
                  >
                    {presetContent(preset)}
                  </button>
                ))}
                <Button asChild variant="ghost" className="mt-1 justify-self-start">
                  <Link href="/settings/presets" onClick={closePreset}>Edit presets</Link>
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent
          className="sm:max-w-md"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            newPresetRef.current?.focus();
          }}
        >
          <DialogHeader>
            <DialogTitle>New preset</DialogTitle>
          </DialogHeader>
          {adding && <NewPreset overview={overview} onDone={() => setAdding(false)} />}
        </DialogContent>
      </Dialog>
    </>
  );
}
