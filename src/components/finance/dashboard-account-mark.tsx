import Image from "next/image";
import { Wallet } from "lucide-react";
import { AccountIcon } from "@/components/finance/category-icon";
import type { Account } from "@/lib/finance/types";

const marks = new Map([
  ["bdo", "bdo.svg"],
  ["bpi", "bpi.svg"],
  ["gcash", "gcash.svg"],
  ["maya", "maya.svg"],
  ["paymaya", "maya.svg"],
  ["unionbank", "unionbank.svg"],
  ["rcbc", "rcbc.svg"],
  ["maribank", "maribank.png"],
]);

export function DashboardAccountMark({ account }: { account: Pick<Account, "name" | "kind"> }) {
  if (account.kind === "cash") {
    return (
      <span className="grid size-8 place-items-center text-primary">
        <Wallet className="size-5" aria-hidden />
      </span>
    );
  }

  const name = account.name.trim().toLowerCase().replace(/[\s-]/g, "");
  const mark = marks.get(name);
  if (!mark) return <AccountIcon kind={account.kind} />;

  return (
    <Image
      src={`/account-marks/${mark}`}
      alt=""
      width={32}
      height={32}
      unoptimized
      className={`size-8 object-contain ${name === "unionbank" ? "" : "p-1"} ${name === "bdo" ? "dark:brightness-150" : ""}`}
    />
  );
}
