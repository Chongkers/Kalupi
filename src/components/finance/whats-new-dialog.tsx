"use client";

import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowLeftRight, Gauge, Landmark, ReceiptText, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { getMeta, setMeta } from "@/lib/local/db";

const release = "1.0.7";
const dismissalKey = `whatsNewDismissed:${release}`;

const features = [
  {
    icon: ArrowLeftRight,
    title: "Utang tracker, Event invites & tracker-only mode",
    detail: "Track money lent or borrowed, invite Kalupi users to Event Expenses, and optionally keep tracker entries out of your main balances.",
  },
  {
    icon: ReceiptText,
    title: "One-time bills, upcoming preview & inline overview",
    detail: "Add one-time or recurring bills, see your next 3 upcoming bills on desktop and mobile, and tap any bill on the dashboard to inspect, pay, or edit.",
  },
  {
    icon: Gauge,
    title: "Budget dials or bars & category breakdown",
    detail: "Switch category limits between bars and compact dials, then tap any category to view all of this month’s expenses inside it.",
  },
  {
    icon: Landmark,
    title: "Bank & e-wallet picker + delete empty accounts",
    detail: "Pick recognized banks and e-wallets with logos, use Other for custom ones, and delete unused accounts once their balance is ₱0.",
  },
  {
    icon: Smartphone,
    title: "Cleaner dashboard, transactions & compact Add entry",
    detail: "Day-grouped transactions with daily net, tighter mobile Add entry, single-row Quick Add, and a refreshed Total balance card.",
  },
];

async function isDismissed() {
  return (await getMeta<boolean>(dismissalKey)) === true;
}

export function WhatsNewDialog() {
  const savedDismissal = useLiveQuery(isDismissed);
  const [dismissed, setDismissed] = useState(false);

  return (
    <Dialog
      open={savedDismissal === false && !dismissed}
      onOpenChange={(open) => {
        if (open) return;
        setDismissed(true);
        void setMeta(dismissalKey, true).catch(() => {
          // Keep the dialog closed for this dashboard visit if storage is unavailable.
        });
      }}
    >
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md motion-reduce:animate-none">
        <DialogHeader className="pr-8">
          <DialogTitle className="text-xl font-semibold">What’s new in {release}</DialogTitle>
          <DialogDescription className="sr-only">Updates in Kalupi {release}.</DialogDescription>
        </DialogHeader>
        <ul className="divide-y">
          {features.map(({ icon: Icon, title, detail }) => (
            <li key={title} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 py-3">
              <span className="grid size-9 place-items-center rounded-lg bg-primary/10 text-primary">
                <Icon aria-hidden="true" className="size-4" />
              </span>
              <div className="grid gap-1">
                <h3 className="font-semibold">{title}</h3>
                <p className="leading-relaxed text-muted-foreground">{detail}</p>
              </div>
            </li>
          ))}
        </ul>
        <DialogFooter>
          <DialogClose asChild>
            <Button className="min-h-11">Got it</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
