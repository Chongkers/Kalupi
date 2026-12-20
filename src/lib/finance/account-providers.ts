import type { AccountKind } from "@/lib/finance/types";

export type AccountProvider = {
  id: string;
  name: string;
  kind: Exclude<AccountKind, "cash">;
  mark: string;
};

export const ACCOUNT_PROVIDERS: AccountProvider[] = [
  { id: "gcash", name: "GCash", kind: "ewallet", mark: "gcash.svg" },
  { id: "maya", name: "Maya", kind: "ewallet", mark: "maya.svg" },
  { id: "bdo", name: "BDO", kind: "bank", mark: "bdo.svg" },
  { id: "bpi", name: "BPI", kind: "bank", mark: "bpi.svg" },
  { id: "unionbank", name: "UnionBank", kind: "bank", mark: "unionbank.svg" },
  { id: "rcbc", name: "RCBC", kind: "bank", mark: "rcbc.svg" },
  { id: "maribank", name: "MariBank", kind: "bank", mark: "maribank.png" },
];

const EXTRA_ALIASES: Record<string, string> = {
  paymaya: "maya.svg",
};

export function findAccountMark(accountName: string): { key: string; mark: string } | null {
  const normalized = accountName.trim().toLowerCase().replace(/[\s-]/g, "");
  if (!normalized) return null;

  const exact = ACCOUNT_PROVIDERS.find((p) => p.id === normalized);
  if (exact) return { key: exact.id, mark: exact.mark };
  if (EXTRA_ALIASES[normalized]) return { key: normalized, mark: EXTRA_ALIASES[normalized] };

  const prefix = ACCOUNT_PROVIDERS.find((p) => normalized.startsWith(p.id));
  if (prefix) return { key: prefix.id, mark: prefix.mark };

  return null;
}
