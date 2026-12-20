// The real mutations against an in-memory IndexedDB. Sync is stubbed: these check what lands on
// the device and what gets queued for Supabase (and in what order), not the network.
import "fake-indexeddb/auto";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearLocalData, db, setMeta, type CategoryRow, type SyncedTable } from "./db";
import { accountBalances } from "@/lib/finance/balances";
import { personBalances, spendingView } from "@/lib/finance/splits";
import { planTarsiImport, readTarsiBackup } from "@/lib/import/tarsi";
import {
  addAccount,
  addSplitPerson,
  completeSetup,
  deleteAccount,
  deleteSplitEntry,
  deleteTransaction,
  editPayback,
  ensureMonthBudget,
  importTarsi,
  leaveTracker,
  logPreset,
  ME as YOU,
  removeMember,
  removeSplitPerson,
  saveBill,
  saveBudget,
  saveSplitBill,
  savePreset,
  saveTracker,
  saveTrackerEntry,
  saveTransaction,
  setCategoryStyle,
  setPresetArchived,
  settleUp,
} from "./mutations";

vi.mock("./sync", () => ({ scheduleSync: vi.fn() }));

const ME = "user-me";
const FRIEND = "user-friend";

// Noon in Manila on Oct 25, 2026. Only Date is faked; Dexie still gets real timers.
vi.useFakeTimers({ toFake: ["Date"] });
vi.setSystemTime(new Date("2026-10-25T04:00:00Z"));
afterAll(() => vi.useRealTimers());

const category = (id: string, name: string, kind: "income" | "expense" = "expense"): CategoryRow => ({
  id,
  user_id: ME,
  name,
  kind,
  archived_at: null,
  updated_at: "2026-10-01T00:00:00Z",
  deleted_at: null,
});

beforeEach(async () => {
  await clearLocalData();
  await setMeta("owner", { userId: ME, email: "me@example.com" });
  await db.categories.bulkPut([category("food", "Food"), category("fare", "Transportation"), category("salary", "Salary", "income")]);
  await db.accounts.put({
    id: "cash",
    user_id: ME,
    name: "Wallet",
    kind: "cash",
    archived_at: null,
    created_at: "2026-10-01T00:00:00Z",
    updated_at: "2026-10-01T00:00:00Z",
    deleted_at: null,
  });
});

/** Tables of the queued changes, oldest first: the order they reach Supabase. */
async function queued() {
  return (await db.outbox.orderBy("seq").toArray()).map((e) => e.table as SyncedTable);
}

async function liveItems(budgetId: string) {
  return (await db.budget_items.where("budget_id").equals(budgetId).toArray()).filter((i) => !i.deleted_at);
}

describe("saveBudget", () => {
  const base = { month: "2026-10-01", totalLimit: "", alsoTemplate: false };

  it("saves the month's limits and queues budget before items", async () => {
    const result = await saveBudget({ ...base, limits: [{ categoryId: "food", amount: "5000" }, { categoryId: "fare", amount: "" }] });
    expect(result).toEqual({});

    const [budget] = await db.budgets.toArray();
    expect(budget).toMatchObject({ month: "2026-10-01", total_limit: null });
    const items = await liveItems(budget.id);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ category_id: "food", limit_amount: 500000 });
    expect(await queued()).toEqual(["budgets", "budget_items"]);
  });

  it("stores a custom overall limit, and clears it when blanked", async () => {
    await saveBudget({ ...base, limits: [], totalLimit: "20,000" });
    expect((await db.budgets.toArray())[0].total_limit).toBe(2000000);

    await saveBudget({ ...base, limits: [], totalLimit: "" });
    expect((await db.budgets.toArray())[0].total_limit).toBeNull();
  });

  it("removes a limit that's blanked (soft delete, so other devices hear about it)", async () => {
    await saveBudget({ ...base, limits: [{ categoryId: "food", amount: "5000" }] });
    await saveBudget({ ...base, limits: [{ categoryId: "food", amount: "" }] });
    const all = await db.budget_items.toArray();
    expect(all).toHaveLength(1);
    expect(all[0].deleted_at).not.toBeNull();
  });

  it("writes the template too when asked, and new months copy it, overall limit included", async () => {
    await saveBudget({ ...base, alsoTemplate: true, totalLimit: "15000", limits: [{ categoryId: "food", amount: "4000" }] });
    const template = (await db.budgets.toArray()).find((b) => b.month === null)!;
    expect(template.total_limit).toBe(1500000);

    await ensureMonthBudget("2026-11-01");
    const november = (await db.budgets.toArray()).find((b) => b.month === "2026-11-01")!;
    expect(november.total_limit).toBe(1500000);
    expect((await liveItems(november.id)).map((i) => i.limit_amount)).toEqual([400000]);
  });

  it("can edit a past month without touching the template", async () => {
    await saveBudget({ month: "2026-08-01", totalLimit: "", alsoTemplate: false, limits: [{ categoryId: "food", amount: "100" }] });
    const months = (await db.budgets.toArray()).map((b) => b.month);
    expect(months).toEqual(["2026-08-01"]);
  });

  it("rejects bad numbers without writing anything", async () => {
    expect((await saveBudget({ ...base, limits: [{ categoryId: "food", amount: "abc" }] })).error).toMatch(/Check the limits/);
    expect((await saveBudget({ ...base, limits: [], totalLimit: "-5" })).error).toMatch(/overall limit/);
    expect(await db.budgets.count()).toBe(0);
    expect(await db.outbox.count()).toBe(0);
  });
});

describe("saveBudget with custom limits", () => {
  const base = { month: "2026-10-01", totalLimit: "", alsoTemplate: false, limits: [] };

  it("creates the category and its limit, category queued first", async () => {
    const result = await saveBudget({ ...base, newCategories: [{ name: " Milk tea ", amount: "1500" }] });
    expect(result).toEqual({});

    const created = (await db.categories.toArray()).find((c) => c.name === "Milk tea")!;
    expect(created).toMatchObject({ kind: "expense", user_id: ME, archived_at: null });
    const [budget] = await db.budgets.toArray();
    expect((await liveItems(budget.id))[0]).toMatchObject({ category_id: created.id, limit_amount: 150000 });
    expect(await queued()).toEqual(["categories", "budgets", "budget_items"]);
  });

  it("skips rows left completely empty", async () => {
    await saveBudget({ ...base, newCategories: [{ name: "", amount: "" }] });
    expect(await db.categories.count()).toBe(3);
  });

  it.each([
    [{ name: "", amount: "100" }, /Give each custom limit a name/],
    [{ name: "Milk tea", amount: "" }, /Give "Milk tea" a limit/],
    [{ name: "food", amount: "100" }, /already have a "food" category/],
    [{ name: "Opening balance", amount: "100" }, /reserved/],
    [{ name: "x".repeat(41), amount: "100" }, /40 characters/],
  ])("rejects %j", async (draft, error) => {
    const result = await saveBudget({ ...base, newCategories: [draft] });
    expect(result.error).toMatch(error);
    expect(await db.outbox.count()).toBe(0);
  });

  it("catches two new rows with the same name", async () => {
    const result = await saveBudget({
      ...base,
      newCategories: [
        { name: "Coffee", amount: "100" },
        { name: "coffee", amount: "200" },
      ],
    });
    expect(result.error).toMatch(/already have a "coffee" category/);
    expect(await db.categories.count()).toBe(3);
  });
});

describe("saveTransaction", () => {
  const input = { type: "expense", amount: "250", accountId: "cash", toAccountId: "", categoryId: "food", occurredOn: "2026-10-25", note: "" };

  it("saves a manual entry by default and a scanned one when told", async () => {
    await saveTransaction(input);
    await saveTransaction({ ...input, source: "scan" });
    const sources = (await db.transactions.toArray()).map((t) => t.source).sort();
    expect(sources).toEqual(["manual", "scan"]);
  });

  it("checks the category matches the type", async () => {
    expect((await saveTransaction({ ...input, type: "income" })).error).toMatch(/income category/);
  });

  it("needs two different accounts for a transfer", async () => {
    expect((await saveTransaction({ ...input, type: "transfer", toAccountId: "cash" })).error).toMatch(/two different/);
  });
});

describe("trackers", () => {
  async function newTracker() {
    const { id } = await saveTracker({ name: "Baguio trip", target: "20000", targetDate: "" });
    return id!;
  }
  const add = (trackerId: string, amount: string, type: "contribution" | "withdrawal" = "contribution") =>
    saveTrackerEntry({ trackerId, type, amount, accountId: "cash", occurredOn: "2026-10-25", note: "" });

  it("creates the tracker and an owner membership that isn't sent (the server's trigger makes it)", async () => {
    const id = await newTracker();
    expect(await db.trackers.get(id)).toMatchObject({ name: "Baguio trip", target_amount: 2000000, created_by: ME });
    expect(await db.tracker_members.get([id, ME])).toMatchObject({ role: "owner" });
    expect(await queued()).toEqual(["trackers"]);
  });

  it("lets you withdraw only what you put in", async () => {
    const id = await newTracker();
    await add(id, "500");
    expect((await add(id, "600", "withdrawal")).error).toMatch(/up to ₱500.00/);
    expect(await add(id, "500", "withdrawal")).toEqual({});
  });

  it("refuses entries on trackers you're not in", async () => {
    expect((await add("someone-elses", "100")).error).toMatch(/not a member/);
  });

  it("on leaving, withdraws your share first, then the membership change", async () => {
    await db.trackers.put({
      id: "shared",
      name: "Phone",
      target_amount: 100000,
      target_date: null,
      created_by: FRIEND,
      archived_at: null,
      created_at: "2026-10-01T00:00:00Z",
      updated_at: "2026-10-01T00:00:00Z",
      deleted_at: null,
    });
    await db.tracker_members.put({ tracker_id: "shared", user_id: ME, role: "editor", joined_at: "", updated_at: "", deleted_at: null });
    await add("shared", "300");
    await db.outbox.clear();

    expect(await leaveTracker("shared")).toEqual({});
    expect(await queued()).toEqual(["transactions", "tracker_members"]);
    const withdrawal = (await db.transactions.toArray()).find((t) => t.type === "withdrawal")!;
    expect(withdrawal).toMatchObject({ amount: 30000, tracker_id: "shared", occurred_on: "2026-10-25" });
    expect((await db.tracker_members.get(["shared", ME]))!.deleted_at).not.toBeNull();
  });

  it("doesn't let the owner leave, or editors remove people", async () => {
    const id = await newTracker();
    expect((await leaveTracker(id)).error).toMatch(/owner can't leave/);

    await db.tracker_members.put({ tracker_id: id, user_id: ME, role: "editor", joined_at: "", updated_at: "", deleted_at: null });
    expect((await removeMember(id, FRIEND)).error).toMatch(/Only the owner/);
  });
});

describe("presets", () => {
  it("logs a preset for today with its own source, at a changed amount", async () => {
    await savePreset({ name: "Jeep fare", type: "expense", amount: "13", accountId: "", categoryId: "fare", trackerId: "" });
    const [preset] = await db.presets.toArray();

    expect(await logPreset(preset.id, "15", "cash")).toEqual({});
    const [entry] = await db.transactions.toArray();
    expect(entry).toMatchObject({ type: "expense", amount: 1500, category_id: "fare", source: "preset", note: "Jeep fare", occurred_on: "2026-10-25" });
  });

  it("sends a tracker preset to the tracker", async () => {
    const { id } = await saveTracker({ name: "Trip", target: "1000", targetDate: "" });
    await savePreset({ name: "Weekly save", type: "contribution", amount: "200", accountId: "cash", categoryId: "", trackerId: id! });
    const [preset] = await db.presets.toArray();
    expect(preset).toMatchObject({ tracker_id: id, category_id: null, account_id: "cash" });

    await logPreset(preset.id, "200", "cash");
    expect((await db.transactions.toArray())[0]).toMatchObject({ type: "contribution", tracker_id: id, source: "preset" });
  });

  it("archives and restores", async () => {
    await savePreset({ name: "Coffee", type: "expense", amount: "120", accountId: "", categoryId: "food", trackerId: "" });
    const [preset] = await db.presets.toArray();
    await setPresetArchived(preset.id, true);
    expect((await db.presets.get(preset.id))!.archived_at).not.toBeNull();
    await setPresetArchived(preset.id, false);
    expect((await db.presets.get(preset.id))!.archived_at).toBeNull();
  });

  it("needs a category for expenses and a tracker for contributions", async () => {
    const base = { name: "X", amount: "1", accountId: "" };
    expect((await savePreset({ ...base, type: "expense", categoryId: "", trackerId: "" })).error).toMatch(/category/);
    expect((await savePreset({ ...base, type: "contribution", categoryId: "", trackerId: "" })).error).toMatch(/tracker/);
  });
});

describe("completeSetup (v1.0.1 budget choice)", () => {
  const accounts = [{ name: "GCash", kind: "ewallet" as const, balance: "1000" }];

  it("saves one total budget with no category limits", async () => {
    expect(await completeSetup({ accounts, limits: [{ categoryId: "food", amount: "5000" }], totalLimit: "20000" })).toEqual({});
    const [template] = await db.budgets.toArray();
    expect(template).toMatchObject({ month: null, total_limit: 2000000 });
    expect(await liveItems(template.id)).toEqual([]);
  });

  it("saves per-category limits when no total is given", async () => {
    await completeSetup({ accounts, limits: [{ categoryId: "food", amount: "5000" }], totalLimit: "" });
    const [template] = await db.budgets.toArray();
    expect(template.total_limit).toBeNull();
    expect((await liveItems(template.id)).map((i) => i.limit_amount)).toEqual([500000]);
  });

  it("switching to a total drops the template's category limits", async () => {
    await completeSetup({ accounts, limits: [{ categoryId: "food", amount: "5000" }], totalLimit: "" });
    await completeSetup({ accounts: [{ ...accounts[0], name: "Cash" }], limits: [], totalLimit: "20000" });
    const [template] = await db.budgets.toArray();
    expect(template.total_limit).toBe(2000000);
    expect(await liveItems(template.id)).toEqual([]);
  });

  it("switching to category limits clears the template's total", async () => {
    await completeSetup({ accounts, limits: [], totalLimit: "20000" });
    await completeSetup({ accounts: [{ ...accounts[0], name: "Cash" }], limits: [{ categoryId: "food", amount: "5000" }], totalLimit: "" });
    const [template] = await db.budgets.toArray();
    expect(template.total_limit).toBeNull();
    expect((await liveItems(template.id)).map((i) => i.limit_amount)).toEqual([500000]);
  });

  it("rejects a bad total", async () => {
    expect((await completeSetup({ accounts, limits: [], totalLimit: "lots" })).error).toMatch(/monthly budget/);
  });
});

describe("setCategoryStyle", () => {
  it("saves a picked icon and color, and clears them back to automatic", async () => {
    expect(await setCategoryStyle("food", "coffee", "aqua")).toEqual({});
    expect(await db.categories.get("food")).toMatchObject({ icon: "coffee", color: "aqua" });
    expect(await queued()).toEqual(["categories"]);

    await setCategoryStyle("food", null, null);
    expect(await db.categories.get("food")).toMatchObject({ icon: null, color: null });
  });

  it("refuses icons and colors that don't exist", async () => {
    expect((await setCategoryStyle("food", "rocket", null)).error).toMatch(/icons/);
    expect((await setCategoryStyle("food", null, "teal")).error).toMatch(/colors/);
    expect(await db.outbox.count()).toBe(0);
  });
});

describe("settle-up trackers (v1.0.3)", () => {
  const live = async () => ({
    transactions: (await db.transactions.toArray()).filter((t) => !t.deleted_at),
    shares: (await db.split_shares.toArray()).filter((s) => !s.deleted_at),
  });

  async function setup() {
    const { id } = await saveTracker({ kind: "split", name: "Boracay trip", target: "", targetDate: "" });
    const enzo = (await addSplitPerson(id!, "Enzo")).id!;
    const law = (await addSplitPerson(id!, "Lawrence")).id!;
    const bill = { trackerId: id!, note: "Dinner", amount: "1000", occurredOn: "2026-10-24", categoryId: "food", accountId: "cash" };
    return { trackerId: id!, enzo, law, bill };
  }

  it("creates a settle-up tracker with no target", async () => {
    const { trackerId } = await setup();
    expect(await db.trackers.get(trackerId)).toMatchObject({ kind: "split", target_amount: null });
    expect(await saveTracker({ kind: "goal", name: "Phone", target: "", targetDate: "" })).toEqual({ error: expect.stringMatching(/target/) });
  });

  it("you paid: full amount leaves the account, friends owe their share, budget counts yours", async () => {
    const { enzo, law, bill } = await setup();
    expect(await saveSplitBill({ ...bill, paidBy: YOU, participants: [YOU, enzo, law, "nobody"], mode: "equal" })).toEqual({});

    const { transactions, shares } = await live();
    expect(transactions).toEqual([expect.objectContaining({ type: "expense", amount: 100000, tracker_id: bill.trackerId })]);
    // ₱1,000 / 3: you take the leftover centavo
    const balances = personBalances(shares);
    expect(balances.get(enzo)).toBe(33333);
    expect(balances.get(law)).toBe(33333);
    expect(accountBalances(transactions).get("cash")).toBe(-100000);
    expect(spendingView(transactions, shares)[0].amount).toBe(33334);
    expect(await queued()).toEqual(["trackers", "split_people", "split_people", "transactions", "split_shares", "split_shares"]);
  });

  it("a friend paid: only your share is recorded, against the budget, with no account change", async () => {
    const { enzo, law, bill } = await setup();
    await saveSplitBill({ ...bill, paidBy: enzo, participants: [YOU, enzo, law], mode: "exact", exact: { [YOU]: "400", [enzo]: "300", [law]: "300" } });

    const { transactions, shares } = await live();
    expect(transactions).toEqual([]);
    expect(shares).toEqual([expect.objectContaining({ person_id: enzo, amount: -40000, category_id: "food", transaction_id: null })]);
    expect(spendingView(transactions, shares)).toEqual([expect.objectContaining({ type: "expense", amount: 40000, category_id: "food" })]);
  });

  it("rejects bills that don't add up or don't involve anyone else", async () => {
    const { enzo, bill } = await setup();
    expect((await saveSplitBill({ ...bill, paidBy: YOU, participants: [YOU, enzo], mode: "exact", exact: { [YOU]: "500", [enzo]: "400" } })).error).toMatch(
      /add up to ₱900/,
    );
    expect((await saveSplitBill({ ...bill, paidBy: YOU, participants: [YOU], mode: "equal" })).error).toMatch(/normal expense/);
    expect((await saveSplitBill({ ...bill, paidBy: enzo, participants: [enzo], mode: "equal" })).error).toMatch(/not part of this bill/);
    expect(await db.outbox.where("key").anyOf((await db.split_shares.toArray()).map((s) => s.id)).count()).toBe(0);
  });

  it("settles up partly then fully, money in without counting as income", async () => {
    const { enzo, law, bill } = await setup();
    await saveSplitBill({ ...bill, paidBy: YOU, participants: [YOU, enzo, law], mode: "equal" });
    const settle = { trackerId: bill.trackerId, personId: enzo, accountId: "cash", occurredOn: "2026-10-25" };

    expect((await settleUp({ ...settle, amount: "400" })).error).toMatch(/more than the ₱333.33 Enzo owes you/);
    expect(await settleUp({ ...settle, amount: "200" })).toEqual({});
    expect(await settleUp({ ...settle, amount: "133.33" })).toEqual({});
    expect((await settleUp({ ...settle, amount: "1" })).error).toMatch(/already square/);

    const { transactions, shares } = await live();
    expect(personBalances(shares).get(enzo)).toBe(0);
    expect(transactions.filter((t) => t.type === "settle_in").map((t) => t.amount).sort()).toEqual([13333, 20000]);
    expect(accountBalances(transactions).get("cash")).toBe(-100000 + 33333);
    expect(spendingView(transactions, shares).filter((t) => t.type === "income")).toEqual([]);
  });

  it("editing a payback changes its amount, account and date, but never past what was owed", async () => {
    const { enzo, law, bill } = await setup();
    await saveSplitBill({ ...bill, paidBy: YOU, participants: [YOU, enzo, law], mode: "equal" });
    await db.accounts.put({ ...(await db.accounts.get("cash"))!, id: "gcash", name: "GCash", kind: "ewallet" });
    await settleUp({ trackerId: bill.trackerId, personId: enzo, amount: "200", accountId: "cash", occurredOn: "2026-10-25" });
    const [payback] = (await live()).transactions.filter((t) => t.type === "settle_in");
    const edit = { id: payback.id, accountId: "gcash", occurredOn: "2026-10-24" };

    // Enzo owed ₱333.33 before this payback, not the ₱133.33 left after it
    expect((await editPayback({ ...edit, amount: "400" })).error).toMatch(/more than the ₱333.33 Enzo owed you/);
    expect(await editPayback({ ...edit, amount: "333.33" })).toEqual({});

    const { transactions, shares } = await live();
    expect(transactions.filter((t) => t.type === "settle_in")).toEqual([
      expect.objectContaining({ id: payback.id, amount: 33333, account_id: "gcash", occurred_on: "2026-10-24" }),
    ]);
    expect(personBalances(shares).get(enzo)).toBe(0);
    expect(accountBalances(transactions).get("gcash")).toBe(33333);
  });

  it("you owe a friend: paying them back takes money out of the account", async () => {
    const { enzo, bill } = await setup();
    await saveSplitBill({ ...bill, paidBy: enzo, participants: [YOU, enzo], mode: "equal" });
    expect(await settleUp({ trackerId: bill.trackerId, personId: enzo, amount: "500", accountId: "cash", occurredOn: "2026-10-25" })).toEqual({});

    const { transactions, shares } = await live();
    expect(transactions).toEqual([expect.objectContaining({ type: "settle_out", amount: 50000, note: "You paid Enzo back" })]);
    expect(personBalances(shares).get(enzo)).toBe(0);
    expect(accountBalances(transactions).get("cash")).toBe(-50000);
  });

  it("deleting a bill removes its shares too, from the tracker or the transactions list", async () => {
    const { enzo, law, bill } = await setup();
    await saveSplitBill({ ...bill, paidBy: YOU, participants: [YOU, enzo, law], mode: "equal" });
    const [expense] = (await live()).transactions;
    await deleteTransaction(expense.id);
    expect((await live()).shares).toEqual([]);

    await saveSplitBill({ ...bill, paidBy: enzo, participants: [YOU, enzo], mode: "equal" });
    const [share] = (await live()).shares;
    await deleteSplitEntry(share.id);
    expect((await live()).shares).toEqual([]);
  });

  it("people: no duplicates, and only removed once settled", async () => {
    const { trackerId, enzo, bill } = await setup();
    expect((await addSplitPerson(trackerId, " enzo ")).error).toMatch(/already on the list/);
    await saveSplitBill({ ...bill, paidBy: YOU, participants: [YOU, enzo], mode: "equal" });
    expect((await removeSplitPerson(enzo)).error).toMatch(/Settle up with Enzo first/);
  });

  it("settle-up trackers don't take contributions or presets", async () => {
    const { trackerId } = await setup();
    expect(
      (await saveTrackerEntry({ trackerId, type: "contribution", amount: "100", accountId: "cash", occurredOn: "2026-10-25", note: "" })).error,
    ).toMatch(/bill or a payback/);
    expect((await savePreset({ name: "Trip", type: "contribution", amount: "100", accountId: "", categoryId: "", trackerId })).error).toMatch(
      /saving trackers/,
    );
  });
});

describe("importTarsi (replace)", () => {
  const HEADER = "recordType,id,name,icon,amount,balance,category,tagId,note,date,createdAt,accountId";
  const plan = planTarsiImport(
    readTarsiBackup(
      [
        HEADER,
        "account,t-cash,Wallet,wallet-outline,,500,,,,,2026-10-01T01:00:00.000Z,",
        "account,t-gcash,GCash,phone-portrait-outline,,250.50,,,,,2026-10-01T01:00:00.000Z,",
        "expense,e1,,,100,,food,,Kape,2026-10-02,2026-10-02T01:00:00.000Z,t-cash",
        "expense,e2,,,49.50,,fees,,Load,2026-10-03,2026-10-03T01:00:00.000Z,t-gcash",
        "income,i1,,,300,,,allowance,Baon,2026-10-04,2026-10-04T01:00:00.000Z,t-gcash",
      ].join("\n"),
    ),
  );

  beforeEach(async () => {
    // Something already here to replace: a manual expense on the existing "Wallet"
    await saveTransaction({ type: "expense", amount: "999", accountId: "cash", toAccountId: "", categoryId: "food", occurredOn: "2026-10-20", note: "old" });
    await db.outbox.clear();
  });

  it("ends with Tarsi's accounts, entries and balances", async () => {
    expect(await importTarsi(plan)).toEqual({ added: 3 });

    const accounts = (await db.accounts.toArray()).filter((a) => !a.deleted_at);
    expect(accounts.map((a) => a.name).sort()).toEqual(["GCash", "Wallet"]);
    // The existing "Wallet" is reused (names are unique even after a delete)
    expect(accounts.find((a) => a.name === "Wallet")!.id).toBe("cash");

    const live = (await db.transactions.toArray()).filter((t) => !t.deleted_at);
    expect(live.some((t) => t.note === "old")).toBe(false);
    const balances = accountBalances(live);
    expect(balances.get("cash")).toBe(50000);
    expect(balances.get(accounts.find((a) => a.name === "GCash")!.id)).toBe(25050);
  });

  it("reuses matching categories and creates the missing ones", async () => {
    await importTarsi(plan);
    const categories = (await db.categories.toArray()).filter((c) => !c.deleted_at);
    const names = categories.map((c) => `${c.kind}:${c.name}`);
    expect(names).toEqual(expect.arrayContaining(["expense:Food", "expense:Fees", "income:Allowance", "income:Opening balance"]));
    // "food" maps to "Food & Dining", which this test user doesn't have, so it's created
    expect(names).toContain("expense:Food & Dining");
    const kape = (await db.transactions.toArray()).find((t) => t.note === "Kape")!;
    expect(categories.find((c) => c.id === kape.category_id)!.name).toBe("Food & Dining");
  });

  it("queues removals first and new rows after their accounts and categories", async () => {
    await importTarsi(plan);
    const order = await queued();
    expect(order[0]).toBe("transactions"); // removing the old entry
    const firstNewEntry = order.indexOf("transactions", 1);
    expect(order.lastIndexOf("accounts")).toBeLessThan(firstNewEntry);
    expect(order.lastIndexOf("categories")).toBeLessThan(firstNewEntry);
  });

  it("keeps the original dates and notes", async () => {
    await importTarsi(plan);
    const load = (await db.transactions.toArray()).find((t) => t.note === "Load")!;
    expect(load).toMatchObject({ type: "expense", amount: 4950, occurred_on: "2026-10-03", created_at: "2026-10-03T01:00:00.000Z" });
  });
});

describe("utang trackers & tracker-only mode", () => {
  it("creates an utang tracker and logs repayments in tracker-only mode without touching transactions", async () => {
    const res = await saveTracker({
      kind: "utang",
      name: "Emergency cash",
      target: "1500",
      targetDate: "2026-12-31",
      recordInLedger: false,
      utangDirection: "lent",
      utangPerson: "Marco",
    });
    expect(res.error).toBeUndefined();
    const tracker = (await db.trackers.get(res.id!))!;
    expect(tracker.kind).toBe("utang");
    expect(tracker.record_in_ledger).toBe(false);
    expect(tracker.utang_direction).toBe("lent");
    expect(tracker.utang_person).toBe("Marco");

    const payRes = await saveTrackerEntry({
      trackerId: tracker.id,
      type: "settle_in",
      amount: "500",
      accountId: "",
      occurredOn: "2026-12-19",
      note: "Partial payment",
    });
    expect(payRes).toEqual({});
    expect(await db.transactions.count()).toBe(0);
    expect(await db.tracker_entries.count()).toBe(1);
  });

  it("skips creating transactions on split trackers when recordInLedger is false", async () => {
    const { id: trackerId } = await saveTracker({
      kind: "split",
      name: "Team lunch",
      target: "",
      targetDate: "",
      recordInLedger: false,
    });
    await addSplitPerson(trackerId!, "Ana");
    const ana = (await db.split_people.toArray()).find((p) => p.tracker_id === trackerId)!;

    const billRes = await saveSplitBill({
      trackerId: trackerId!,
      note: "Pizza",
      amount: "1000",
      occurredOn: "2026-12-19",
      categoryId: "food",
      paidBy: YOU,
      accountId: "",
      participants: [YOU, ana.id],
      mode: "equal",
    });
    expect(billRes).toEqual({});
    expect(await db.transactions.count()).toBe(0);
    expect(await db.split_shares.count()).toBe(1);
  });
});

describe("deleteAccount", () => {
  it("blocks deleting an account with a non-zero balance or the last active account", async () => {
    await addAccount("GCash", "ewallet", "500");
    const gcash = (await db.accounts.toArray()).find((a) => a.name === "GCash")!;

    expect((await deleteAccount(gcash.id)).error).toMatch(/Empty GCash first/);

    await saveTransaction({
      type: "expense",
      amount: "500",
      accountId: gcash.id,
      toAccountId: "",
      categoryId: "food",
      occurredOn: "2026-12-18",
      note: "Spent all",
    });

    expect(await deleteAccount(gcash.id)).toEqual({});
    expect((await db.accounts.get(gcash.id))?.deleted_at).not.toBeNull();

    expect((await deleteAccount("cash")).error).toMatch(/Keep at least one active account/);
  });

  it("clears default account_id on bills and presets while keeping transactions", async () => {
    await addAccount("BDO", "bank", "");
    const bdo = (await db.accounts.toArray()).find((a) => a.name === "BDO")!;
    await saveBill({
      name: "Internet",
      amount: "1500",
      categoryId: "food",
      accountId: bdo.id,
      dueDay: 15,
      startsOn: "2026-12-01",
      payments: "",
    });
    await savePreset({
      name: "Coffee",
      type: "expense",
      amount: "150",
      accountId: bdo.id,
      categoryId: "food",
      trackerId: "",
    });

    expect(await deleteAccount(bdo.id)).toEqual({});
    const bill = (await db.bills.toArray())[0]!;
    const preset = (await db.presets.toArray())[0]!;
    expect(bill.account_id).toBeNull();
    expect(preset.account_id).toBeNull();
  });
});
