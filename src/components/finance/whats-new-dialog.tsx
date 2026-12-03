"use client";

import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Calculator, LayoutGrid } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { getMeta, setMeta } from "@/lib/local/db";

const release = "1.0.6";
const dismissalKey = `whatsNewDismissed:${release}`;

const features = [
  {
    icon: Calculator,
    title: "Calculate in Add entry",
    detail: "Tap the calculator beside Presets, then tap Use amount to fill in the result.",
  },
  {
    icon: LayoutGrid,
    title: "Arrange your mobile dashboard",
    detail: "See bill and budget previews. Go to Settings → Customize sections to pair or reorder your cards.",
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
          <DialogDescription className="sr-only">Updates to Add entry and the mobile dashboard.</DialogDescription>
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
