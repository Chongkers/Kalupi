"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { AddEntryLink } from "@/components/finance/add-entry";
import { ArrowDownUp, ChartPie, ChevronRight, HandCoins, Plus, ReceiptText, Wallet, Target, type LucideIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { SetupDialog } from "@/components/setup/setup-dialog";
import { BudgetLimitsView, BudgetVisualToggle } from "@/components/finance/budget-bar";
import { CategoryIcon } from "@/components/finance/category-icon";
import { DashboardSectionCard, DashboardSections } from "@/components/finance/dashboard-sections";
import { DashboardAccountMark } from "@/components/finance/dashboard-account-mark";
import { QuickAdd } from "@/components/finance/quick-add";
import { WhatsNewDialog } from "@/components/finance/whats-new-dialog";
import { BillDueRow, BillOverviewDialog, PayBillDialog } from "@/components/bills/bill-due";
import { ProgressRing } from "@/components/trackers/progress-ring";
import { BudgetDial, FlowStat, noSpendStreak, StreakPill, weeklyTotals } from "@/components/finance/month-stats";
import { RecentTransactionList } from "@/components/finance/transaction-list";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { addMonths, dayOfMonth, formatDay, formatMonth, monthStart } from "@/lib/dates";
import { dailyTotals, groupByDay, inAndOut } from "@/lib/finance/list";
import { needsConfirming, unpaidTotal, type BillDue } from "@/lib/finance/bills";
import { ACCOUNT_KIND_LABELS } from "@/lib/finance/types";
import { setMeta } from "@/lib/local/db";
import { useOverview, useTrackers, type Overview, type TrackerView } from "@/lib/local/hooks";
import { formatPeso, formatSignedPeso } from "@/lib/money";

const statLabel = "text-base font-semibold leading-tight text-foreground";
const linkClass =
  "inline-flex items-center gap-0.5 rounded-md px-2 py-1 text-sm font-medium text-primary transition-colors hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

function DashboardSummaryTile({ href, title, icon: Icon, value, detail, preview }: {
  href: "/budgets" | "/bills" | "/trackers";
  title: string;
  icon: LucideIcon;
  value: string;
  detail?: string;
  preview?: ReactNode;
}) {
  return (
    <Link href={href} className="flex aspect-square min-w-0 flex-col justify-between gap-2 rounded-xl bg-card p-3 text-card-foreground ring-1 ring-foreground/10 transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
      <span className="flex items-center gap-1.5 text-sm font-semibold">
        <Icon aria-hidden="true" className="size-4 shrink-0 text-primary" />
        {title}
      </span>
      {preview}
      <span className="flex flex-col gap-1">
        <span className="text-base leading-tight font-semibold tabular-nums wrap-anywhere">{value}</span>
        {detail && <span className="text-xs leading-tight text-muted-foreground">{detail}</span>}
      </span>
    </Link>
  );
}

function MonthLine({ today }: { today: string }) {
  const { day, of } = dayOfMonth(today);
  return (
    <>
      {formatMonth(monthStart(today))} · day {day} of {of}
    </>
  );
}

function splitLine(owedToYou: number, youOwe: number) {
  if (owedToYou === 0 && youOwe === 0) return "All settled";
  return [
    owedToYou > 0 && `${formatPeso(owedToYou, { whole: true })} owed to you`,
    youOwe > 0 && `you owe ${formatPeso(youOwe, { whole: true })}`,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** Next 3 upcoming/open bills (looking ahead across future months if this month is clear). */
function BillsCard({ overview }: { overview: Overview }) {
  const [inspecting, setInspecting] = useState<BillDue | null>(null);
  const [paying, setPaying] = useState<BillDue | null>(null);
  const shown = overview.upcomingBills;
  const categoryById = new Map(overview.categories.map((c) => [c.id, c]));
  const billRow = inspecting ? overview.bills.find((b) => b.id === inspecting.bill.id) : undefined;

  return (
    <>
      <DashboardSectionCard
        section="bills"
        action={
          <Link href="/bills" className={linkClass}>
            See all
            <ChevronRight className="size-3.5" aria-hidden />
          </Link>
        }
      >
        {shown.length > 0 ? (
          <ul className="flex flex-col gap-0.5">
            {shown.map((due) => (
              <BillDueRow
                key={`${due.bill.id}:${due.month}`}
                due={due}
                category={categoryById.get(due.bill.category_id)}
                today={overview.today}
                onPayDifferently={setPaying}
                onInspect={setInspecting}
                hideMenu
              />
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">No upcoming bills scheduled.</p>
        )}
      </DashboardSectionCard>
      <BillOverviewDialog
        due={inspecting}
        billRow={billRow}
        categories={overview.categories}
        accounts={overview.accounts}
        today={overview.today}
        onPay={setPaying}
        onClose={() => setInspecting(null)}
      />
      <PayBillDialog due={paying} accounts={overview.accounts} onClose={() => setPaying(null)} />
    </>
  );
}

function TrackersSummaryTile({ active }: { active: TrackerView[] }) {
  const first = active[0];
  return (
    <DashboardSummaryTile
      href="/trackers"
      title="Trackers"
      icon={Target}
      value={active.length ? `${active.length} active` : "View trackers"}
      preview={first && (
        <span className="flex min-w-0 items-center gap-2 text-xs">
          {first.kind === "split" ? (
            <HandCoins aria-hidden="true" className="size-5 shrink-0 text-primary" />
          ) : first.kind === "utang" ? (
            <ProgressRing percent={first.principal > 0 ? (first.paid / first.principal) * 100 : 100} size="size-8" compact />
          ) : (
            <ProgressRing percent={(first.total / first.target_amount) * 100} size="size-8" compact />
          )}
          <span className="truncate font-medium">{first.name}</span>
        </span>
      )}
    />
  );
}

function TrackersCard({ active }: { active: TrackerView[] }) {
  return (
    <DashboardSectionCard
      section="trackers"
      action={
        <Link href="/trackers" className={linkClass}>
          See all
        </Link>
      }
    >
      <ul className="flex flex-col gap-3">
        {active.slice(0, 3).map((t) => (
          <li key={t.id}>
            <Link href={`/trackers/view?id=${t.id}`} className="flex items-center gap-3 rounded-lg transition-colors hover:bg-accent/40">
              {t.kind === "split" ? (
                <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
                  <HandCoins className="size-6" />
                </span>
              ) : t.kind === "utang" ? (
                <ProgressRing percent={t.principal > 0 ? (t.paid / t.principal) * 100 : 100} size="size-14" compact />
              ) : (
                <ProgressRing percent={(t.total / t.target_amount) * 100} size="size-14" compact />
              )}
              <span className="flex min-w-0 flex-col">
                <span className="truncate font-medium">{t.name}</span>
                <span className="text-sm text-muted-foreground tabular-nums">
                  {t.kind === "split"
                    ? splitLine(t.owedToYou, t.youOwe)
                    : t.kind === "utang"
                      ? t.settled
                        ? "Settled"
                        : t.direction === "lent"
                          ? `${t.person} owes ${formatPeso(t.remaining, { whole: true })}`
                          : `You owe ${t.person} ${formatPeso(t.remaining, { whole: true })}`
                      : `${formatPeso(t.total, { whole: true })} of ${formatPeso(t.target_amount, { whole: true })}`}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </DashboardSectionCard>
  );
}

function Dashboard({ overview }: { overview: Overview }) {
  const trackerData = useTrackers();
  const activeTrackers = trackerData?.trackers.filter(tracker => !tracker.archived) ?? [];
  // Spending counts your share of split bills, not what you fronted for friends
  const { accounts, categories, available, budget, today, monthSpending } = overview;
  const { moneyIn, moneyOut } = inAndOut(monthSpending, overview.openingBalanceId);
  // Bills still to pay this month (and last month's unconfirmed ones)
  const billsLeft = unpaidTotal(overview.billDues);
  const billsToConfirm = needsConfirming(overview.billDues).length;
  const hasBills = overview.bills.some((bill) => !bill.archived_at);
  const nextBill = overview.upcomingBills[0];
  const budgetCategory = budget?.lines.find((line) => line.limit > 0);
  const budgetPreviewPercent = budgetCategory
    ? Math.round((budgetCategory.spent / budgetCategory.limit) * 100)
    : budget?.percentUsed ?? 0;
  // Optionally counts settle-ups as if everyone had paid: + what friends owe you, − what you owe them
  const { owedToYou, youOwe } = overview.owed;
  const hasOwed = owedToYou > 0 || youOwe > 0;
  const balance = available + (overview.countOwed ? owedToYou - youOwe : 0);
  const { day, of } = dayOfMonth(today);
  const inDays = dailyTotals(monthSpending, "income", of, overview.openingBalanceId);
  const outDays = dailyTotals(monthSpending, "expense", of);
  const incomeWeeks = weeklyTotals(inDays);
  const expenseWeeks = weeklyTotals(outDays);
  const peak = Math.max(1, ...[...incomeWeeks, ...expenseWeeks].map(week => week.total));
  const net = moneyIn - moneyOut;

  // Last month up to the same day, so a half-finished month compares fairly
  const prevStart = addMonths(monthStart(today), -1);
  const prevEnd = `${prevStart.slice(0, 8)}${String(Math.min(day, dayOfMonth(prevStart).of)).padStart(2, "0")}`;
  const prev = inAndOut(
    overview.spending.filter((t) => t.occurred_on >= prevStart && t.occurred_on <= prevEnd),
    overview.openingBalanceId,
  );
  const prevLabel = formatMonth(prevStart).slice(0, 3);
  const incomeCount = inDays.filter((d) => d > 0).length;
  const expenseCount = monthSpending.filter((t) => t.type === "expense" && t.amount > 0).length;

  const recent = groupByDay(overview.transactions).flatMap((g) => g.items);
  const activeAccounts = accounts.filter((a) => !a.archived);

  function renderCashFlow(compact: boolean) {
    return (
      <Card className={compact ? "flex aspect-square min-w-0 flex-col justify-between gap-1 p-2.5" : "min-w-0 gap-2"}>
        <CardHeader className={compact ? "p-0" : undefined}>
          <CardTitle className={compact ? "flex items-center gap-1.5 text-sm font-semibold" : statLabel}>
            {compact && <ArrowDownUp aria-hidden="true" className="size-4 shrink-0 text-primary" />}
            Cash flow
          </CardTitle>
        </CardHeader>
        <CardContent className={compact ? "grid gap-1 p-0" : "grid min-w-0 grid-cols-2 gap-3 md:gap-4"}>
          <FlowStat
            compact={compact}
            direction="in"
            days={inDays}
            weeks={incomeWeeks}
            peak={peak}
            today={today}
            lastMonthToDate={prev.moneyIn}
            lastMonthLabel={prevLabel}
            footer={incomeCount > 0 ? `Money came in on ${incomeCount} ${incomeCount === 1 ? "day" : "days"}` : "No income logged yet"}
          />
          <FlowStat
            compact={compact}
            direction="out"
            days={outDays}
            weeks={expenseWeeks}
            peak={peak}
            today={today}
            lastMonthToDate={prev.moneyOut}
            lastMonthLabel={prevLabel}
            footer={
              <span className="flex flex-wrap items-center gap-2">
                <StreakPill days={noSpendStreak(outDays, day)} />
                <span>
                  {expenseCount} {expenseCount === 1 ? "expense" : "expenses"}
                </span>
              </span>
            }
          />
        </CardContent>
      </Card>
    );
  }

  const cashFlow = renderCashFlow(false);

  return (
    <>
      <QuickAdd overview={overview} />

      <div className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_1.15fr]">
        <Card className="min-w-0 bg-[color-mix(in_srgb,var(--card)_94%,var(--primary))]">
          <CardContent className="flex flex-col gap-1">
            <h2 className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
              <Wallet className="size-4 shrink-0 text-primary" aria-hidden />
              Total balance
            </h2>
            <span className={`text-[clamp(1.75rem,3.3vw,2.5rem)] leading-tight font-bold tracking-[-0.03em] tabular-nums [overflow-wrap:anywhere] ${balance < 0 ? "text-expense" : ""}`}>
              {formatPeso(balance)}
            </span>
            <Link
              href="/settings/accounts"
              className="-my-2 inline-flex min-h-11 w-fit items-center gap-0.5 rounded-sm text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {activeAccounts.length === 0
                ? "Add an account"
                : `Across ${activeAccounts.length} ${activeAccounts.length === 1 ? "account" : "accounts"}`}
              <ChevronRight className="size-3.5" aria-hidden />
            </Link>
            {overview.countOwed && hasOwed && (
              <span className="pt-1 text-xs text-muted-foreground">Includes pending settle-ups</span>
            )}
            <dl className="mt-2.5 flex flex-col gap-0.5 border-t border-foreground/10 pt-2 text-sm">
              <div>
                <Link
                  href="/transactions"
                  className="-mx-2 flex min-h-9 items-center justify-between gap-2 rounded-lg px-2 py-1 transition-colors hover:bg-foreground/5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                >
                  <dt className="inline-flex items-center gap-1 text-muted-foreground">
                    Net this month
                    <ChevronRight className="size-3.5 opacity-60" aria-hidden />
                  </dt>
                  <dd
                    className={`font-semibold tabular-nums ${
                      net === 0 ? "text-muted-foreground" : net < 0 ? "text-expense" : "text-income"
                    }`}
                  >
                    {net === 0 ? formatPeso(0) : formatSignedPeso(Math.abs(net), net < 0 ? "out" : "in")}
                  </dd>
                </Link>
              </div>
              {billsLeft > 0 && (
                <div>
                  <Link
                    href="/bills"
                    className="-mx-2 flex min-h-9 items-center justify-between gap-2 rounded-lg px-2 py-1 transition-colors hover:bg-foreground/5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                  >
                    <dt className="inline-flex items-center gap-1 text-muted-foreground">
                      After bills
                      <ChevronRight className="size-3.5 opacity-60" aria-hidden />
                    </dt>
                    <dd className={`font-semibold tabular-nums ${balance - billsLeft < 0 ? "text-expense" : ""}`}>
                      {formatPeso(balance - billsLeft)}
                    </dd>
                  </Link>
                </div>
              )}
            </dl>
            {(hasOwed || overview.countOwed) && (
              <div className="pt-1">
                <label className="flex cursor-pointer items-center justify-between gap-2 text-sm">
                  <span className="text-muted-foreground">
                    Count settle-ups{" "}
                    <span className="tabular-nums">
                      ({formatSignedPeso(Math.abs(owedToYou - youOwe), owedToYou >= youOwe ? "in" : "out")})
                    </span>
                  </span>
                  <Switch
                    checked={overview.countOwed}
                    onCheckedChange={(on) => void setMeta("countOwed", on)}
                    aria-describedby="settle-ups-hint"
                  />
                </label>
                <span id="settle-ups-hint" className="sr-only">
                  Adds what friends owe you to the balance, and subtracts what you owe.
                </span>
              </div>
            )}
          </CardContent>
        </Card>
        <Card className="min-w-0">
          <CardContent className="flex flex-col gap-2">
            {budget && budget.totalLimit > 0 ? (
              <BudgetDial budget={budget} today={today} committed={billsLeft} />
            ) : (
              <>
                <span className={statLabel}>Safe to spend</span>
                <Button asChild size="sm" className="self-start">
                  <Link href="/budgets">
                    <Plus /> Set a monthly budget
                  </Link>
                </Button>
              </>
            )}
          </CardContent>
        </Card>
        <div className="hidden md:col-span-2 md:grid xl:col-span-1">{cashFlow}</div>
      </div>

      <DashboardSections
        mobileSummaries={{
          cashflow: renderCashFlow(true),
          trackers: <TrackersSummaryTile active={activeTrackers} />,

          budgets: (
            <DashboardSummaryTile
              href="/budgets"
              title="Budgets"
              icon={ChartPie}
              value={budget && budget.totalLimit > 0 ? `${budget.percentUsed}% used` : "Set a budget"}
              detail={budget && budget.totalLimit > 0 ? `of ${formatPeso(budget.totalLimit, { whole: true })}` : undefined}
              preview={budget && budget.totalLimit > 0 && (
                <span className="flex min-w-0 flex-col gap-1.5">
                  <span className="flex min-w-0 items-center gap-1.5 text-xs font-medium">
                    {budgetCategory && (
                      <CategoryIcon
                        category={categories.find((category) => category.id === budgetCategory.categoryId) ?? budgetCategory}
                        size="xs"
                      />
                    )}
                    <span className="truncate">{budgetCategory?.name ?? "Monthly budget"}</span>
                    {budgetCategory && <span className="ml-auto shrink-0 text-muted-foreground tabular-nums">{budgetPreviewPercent}%</span>}
                  </span>
                  <span aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <span
                      className={`block h-full rounded-full ${budgetPreviewPercent > 100 ? "bg-expense" : "bg-primary"}`}
                      style={{ width: `${Math.min(100, Math.max(0, budgetPreviewPercent))}%` }}
                    />
                  </span>
                </span>
              )}
            />
          ),
          bills: (
            <DashboardSummaryTile
              href="/bills"
              title="Bills"
              icon={ReceiptText}
              value={
                !hasBills
                  ? "Add a bill"
                  : billsLeft > 0
                    ? formatPeso(billsLeft)
                    : nextBill
                      ? formatPeso(nextBill.bill.amount, { whole: true })
                      : "All paid"
              }
              detail={
                billsToConfirm > 0
                  ? `${billsToConfirm} due or overdue`
                  : billsLeft > 0
                    ? "Left to pay"
                    : nextBill
                      ? "Next upcoming"
                      : undefined
              }
              preview={
                overview.upcomingBills.length > 0 && (
                  <span className="flex min-w-0 flex-col gap-1.5">
                    {overview.upcomingBills.slice(0, 2).map((due) => (
                      <span key={`${due.bill.id}:${due.month}`} className="flex min-w-0 items-center gap-1.5">
                        <CategoryIcon
                          category={categories.find((category) => category.id === due.bill.category_id) ?? due.bill}
                          size="xs"
                          bare
                          className="size-4"
                        />
                        <span className="flex min-w-0 flex-1 flex-col text-xs leading-tight">
                          <span className="truncate font-medium">{due.bill.name}</span>
                          <span className={due.status === "overdue" ? "text-[11px] text-expense" : "text-[11px] text-muted-foreground"}>
                            {due.status === "overdue" ? "Overdue" : due.status === "due" ? "Due today" : formatDay(due.dueOn, today)}
                          </span>
                        </span>
                      </span>
                    ))}
                  </span>
                )
              }
            />
          ),
        }}
        sections={{
          cashflow: cashFlow,
          bills: hasBills && <BillsCard overview={overview} />,
          activity: (
            <DashboardSectionCard
              section="activity"
              contentClassName="flex grow flex-col"
              action={
                <Link href="/transactions" className={linkClass}>
                  See all
                  <ChevronRight className="size-3.5" aria-hidden />
                </Link>
              }
            >
              {recent.length > 0 ? (
                <RecentTransactionList transactions={recent} accounts={accounts} categories={categories} today={today} />
              ) : (
                <p className="text-sm text-muted-foreground">Nothing logged yet. Add your first entry to see it here.</p>
              )}
            </DashboardSectionCard>
          ),
          trackers: activeTrackers.length > 0 && <TrackersCard active={activeTrackers} />,
          budgets: budget && budget.lines.length > 0 && (
            <DashboardSectionCard
              section="budgets"
              contentClassName="flex flex-col gap-4"
              action={
                <div className="flex items-center gap-1.5">
                  <BudgetVisualToggle value={overview.budgetVisual} />
                  <Link href="/budgets" className={linkClass}>
                    Manage
                    <ChevronRight className="size-3.5" aria-hidden />
                  </Link>
                </div>
              }
            >
              <BudgetLimitsView
                lines={budget.lines.slice(0, 5)}
                categories={categories}
                visual={overview.budgetVisual}
                transactions={monthSpending}
                accounts={accounts}
                today={today}
              />
            </DashboardSectionCard>
          ),
          accounts: (
            <DashboardSectionCard
              section="accounts"
              className="min-w-0 @container/accounts"
              action={
                <Link href="/settings/accounts" className={linkClass}>View accounts</Link>
              }
            >
              {activeAccounts.length > 0 ? (
                <ul className="grid gap-2 @lg/accounts:grid-cols-2">
                  {activeAccounts.map((account, index) => {
                    const spanFull = activeAccounts.length % 2 === 1 && index === activeAccounts.length - 1;
                    return (
                    <li key={account.id} className={`min-w-0${spanFull ? " @lg/accounts:col-span-2" : ""}`}>
                      <Link
                        href={{ pathname: "/transactions", query: { account: account.id } }}
                        className="grid min-h-14 grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-2 rounded-lg bg-muted/55 px-2.5 py-2 transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-primary"
                      >
                        <DashboardAccountMark account={account} />
                        <span className="flex min-w-0 flex-col">
                          <span className="text-sm leading-tight font-medium [overflow-wrap:anywhere]">{account.name}</span>
                          <span className="text-xs text-muted-foreground">{ACCOUNT_KIND_LABELS[account.kind]}</span>
                        </span>
                        <span className={`text-sm font-semibold tabular-nums ${account.balance < 0 ? "text-expense" : ""}`}>
                          {formatPeso(account.balance)}
                        </span>
                        <ChevronRight className="size-3.5 text-muted-foreground" aria-hidden />
                      </Link>
                    </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">No active accounts.</p>
              )}
            </DashboardSectionCard>
          ),
        }}
      />
    </>
  );
}

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_1.15fr]">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-36" />
        ))}
      </div>
      <Skeleton className="h-80" />
    </div>
  );
}

export default function DashboardPage() {
  const overview = useOverview();
  // First login: no accounts yet, so the startup wizard opens over a blurred dashboard
  const needsSetup = overview !== undefined && overview.accounts.length === 0;

  const page = (
    <>
      <PageHeader title="Dashboard" description={overview ? <MonthLine today={overview.today} /> : "This month at a glance"}>
        <Button asChild size="lg" className="hidden md:inline-flex">
          <AddEntryLink>
            <Plus /> Add entry
          </AddEntryLink>
        </Button>
      </PageHeader>
      {overview ? <Dashboard overview={overview} /> : <DashboardSkeleton />}
      {overview && !needsSetup && <WhatsNewDialog />}
    </>
  );

  if (!needsSetup) return page;

  const expenseCategories = overview.categories
    .filter((c) => c.kind === "expense" && !c.archived_at)
    .map(({ id, name }) => ({ id, name }));

  return (
    <>
      {/* inert: no tabbing or clicking into the dashboard behind the wizard */}
      <div inert className="flex flex-col gap-6 blur-sm select-none">
        {page}
      </div>
      <SetupDialog expenseCategories={expenseCategories} />
    </>
  );
}
