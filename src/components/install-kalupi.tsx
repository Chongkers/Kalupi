"use client";

import { Download } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { buttonVariants } from "@/components/ui/button";

type InstallPrompt = Event & {
  prompt(): Promise<{ outcome: "accepted" | "dismissed" }>;
};

function isInstallPrompt(event: Event): event is InstallPrompt {
  return "prompt" in event && typeof event.prompt === "function";
}

export function InstallKalupi() {
  const prompt = useRef<InstallPrompt | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    if (
      window.matchMedia("(display-mode: standalone)").matches ||
      ("standalone" in navigator && navigator.standalone === true)
    ) {
      // Older installs and iOS Home Screen shortcuts can still launch at /.
      window.location.replace("/app");
      return;
    }

    function capture(event: Event) {
      if (!isInstallPrompt(event)) return;
      event.preventDefault();
      prompt.current = event;
    }

    function markInstalled() {
      prompt.current = null;
      setInstalled(true);
    }

    window.addEventListener("beforeinstallprompt", capture);
    window.addEventListener("appinstalled", markInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", capture);
      window.removeEventListener("appinstalled", markInstalled);
    };
  }, []);

  if (installed) {
    return <Link className={buttonVariants({ size: "lg" })} href="/app">Open Kalupi</Link>;
  }

  return (
    <a
      className={buttonVariants({ size: "lg" })}
      href="#install"
      onClick={async (event) => {
        const install = prompt.current;
        if (!install) return;
        event.preventDefault();
        prompt.current = null;
        try {
          const { outcome } = await install.prompt();
          if (outcome === "accepted") setInstalled(true);
        } catch {
          window.location.hash = "install";
        }
      }}
    >
      <Download aria-hidden />
      Install Kalupi
    </a>
  );
}
