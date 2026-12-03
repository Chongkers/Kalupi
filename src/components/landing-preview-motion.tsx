"use client";

import { useAnimate } from "motion/react-mini";
import { type ReactNode, useEffect } from "react";

export function LandingPreviewMotion({ children }: { children: ReactNode }) {
  const [scope, animate] = useAnimate<HTMLDivElement>();

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (preference.matches) return;

    const ease = [0.16, 1, 0.3, 1] satisfies [number, number, number, number];
    const frame = animate(
      scope.current,
      { transform: ["translateY(14px)", "translateY(0)"] },
      { duration: 0.65, ease },
    );
    const budget = animate(
      "[data-preview-budget]",
      { transform: ["translateY(8px)", "translateY(0)"], opacity: [0.65, 1] },
      { duration: 0.48, delay: 0.1, ease },
    );
    const dial = animate(
      "[data-preview-budget] .stroke-primary",
      { opacity: [0, 1] },
      { duration: 0.35, delay: 0.24, ease },
    );

    function cancel() {
      frame.cancel();
      budget.cancel();
      dial.cancel();
    }

    preference.addEventListener("change", cancel);
    return () => {
      preference.removeEventListener("change", cancel);
      cancel();
    };
  }, [animate, scope]);

  return <div ref={scope} className="landing-preview">{children}</div>;
}
