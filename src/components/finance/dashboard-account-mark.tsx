import Image from "next/image";
import { Wallet } from "lucide-react";
import { AccountIcon } from "@/components/finance/category-icon";
import { findAccountMark } from "@/lib/finance/account-providers";
import type { Account } from "@/lib/finance/types";

export function DashboardAccountMark({ account }: { account: Pick<Account, "name" | "kind"> }) {
  if (account.kind === "cash") {
    return (
      <span className="grid size-8 place-items-center text-primary">
        <Wallet className="size-5" aria-hidden />
      </span>
    );
  }

  const found = findAccountMark(account.name);
  if (!found) return <AccountIcon kind={account.kind} />;

  return (
    <Image
      src={`/account-marks/${found.mark}`}
      alt=""
      width={32}
      height={32}
      unoptimized
      className={`size-8 object-contain ${found.key === "unionbank" ? "" : "p-1"} ${found.key === "bdo" ? "dark:brightness-150" : ""}`}
    />
  );
}
