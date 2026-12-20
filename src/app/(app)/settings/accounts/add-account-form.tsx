"use client";

import { useActionState, useRef, useState } from "react";
import Image from "next/image";
import { Plus } from "lucide-react";
import { inputClass, selectClass } from "@/components/form-styles";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { ACCOUNT_PROVIDERS } from "@/lib/finance/account-providers";
import { ACCOUNT_KIND_LABELS, type AccountKind } from "@/lib/finance/types";
import { addAccount } from "@/lib/local/mutations";
import type { ManageState } from "../manage-row";

export function AddAccountForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [kind, setKind] = useState<AccountKind>("ewallet");
  const [provider, setProvider] = useState<string>("gcash");
  const [customName, setCustomName] = useState("");

  const providers = ACCOUNT_PROVIDERS.filter((p) => p.kind === kind);
  const isOther = kind === "cash" || provider === "other";
  const selectedProvider = providers.find((p) => p.id === provider);

  const [state, formAction, isPending] = useActionState(async (_prev: ManageState, formData: FormData) => {
    const resolvedName =
      kind === "cash" || provider === "other"
        ? String(formData.get("customName") ?? "")
        : (selectedProvider?.name ?? "");
    const result = await addAccount(resolvedName, kind, String(formData.get("balance") ?? ""));
    if (!result.error) {
      formRef.current?.reset();
      setCustomName("");
    }
    return result;
  }, {});

  function handleKindChange(nextKind: AccountKind) {
    setKind(nextKind);
    const first = ACCOUNT_PROVIDERS.find((p) => p.kind === nextKind);
    setProvider(first?.id ?? "other");
    setCustomName("");
  }

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-3">
      <div className="grid gap-2 sm:grid-cols-[9rem_1fr_10rem_auto]">
        <NativeSelect
          name="kind"
          aria-label="Account type"
          value={kind}
          onChange={(e) => handleKindChange(e.target.value as AccountKind)}
          className="w-full"
          selectClassName={selectClass}
        >
          {Object.entries(ACCOUNT_KIND_LABELS).map(([value, label]) => (
            <NativeSelectOption key={value} value={value}>
              {label}
            </NativeSelectOption>
          ))}
        </NativeSelect>

        {kind === "cash" ? (
          <Input
            name="customName"
            aria-label="Account name"
            placeholder="e.g. Wallet, Petty cash"
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            required
            maxLength={40}
            className={inputClass}
          />
        ) : isOther ? (
          <Input
            name="customName"
            aria-label={kind === "bank" ? "Bank name" : "E-wallet name"}
            placeholder={kind === "bank" ? "Specify bank (e.g. Landbank, GoTyme)" : "Specify e-wallet (e.g. GrabPay, Coins.ph)"}
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            required
            maxLength={40}
            className={inputClass}
          />
        ) : (
          <div className="flex h-11 items-center gap-2 rounded-md border border-input bg-secondary px-3 text-sm font-medium">
            {selectedProvider && (
              <Image
                src={`/account-marks/${selectedProvider.mark}`}
                alt=""
                width={20}
                height={20}
                unoptimized
                className="size-5 object-contain"
              />
            )}
            <span>{selectedProvider?.name}</span>
          </div>
        )}

        <Input name="balance" aria-label="Starting balance" inputMode="decimal" placeholder="₱ Starting balance" className={inputClass} />
        <Button type="submit" size="lg" disabled={isPending} className="h-11">
          <Plus /> Add
        </Button>
      </div>

      {kind !== "cash" && (
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={kind === "bank" ? "Choose bank" : "Choose e-wallet"}>
          {providers.map((p) => (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={provider === p.id}
              onClick={() => setProvider(p.id)}
              className="flex items-center gap-2 rounded-lg border border-input bg-card px-2.5 py-1.5 text-xs font-medium transition-colors hover:bg-accent aria-checked:border-primary aria-checked:bg-primary/10 aria-checked:text-foreground"
            >
              <Image src={`/account-marks/${p.mark}`} alt="" width={18} height={18} unoptimized className="size-4.5 object-contain" />
              {p.name}
            </button>
          ))}
          <button
            type="button"
            role="radio"
            aria-checked={provider === "other"}
            onClick={() => setProvider("other")}
            className="flex items-center gap-1.5 rounded-lg border border-input bg-card px-2.5 py-1.5 text-xs font-medium transition-colors hover:bg-accent aria-checked:border-primary aria-checked:bg-primary/10 aria-checked:text-foreground"
          >
            Other
          </button>
        </div>
      )}

      <FieldError>{state.error}</FieldError>
    </form>
  );
}
