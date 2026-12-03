import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Bus, Coffee, HandCoins, Plus, ShoppingBasket, Smartphone } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { BudgetDial } from "@/components/finance/month-stats";
import { LandingPreviewMotion } from "@/components/landing-preview-motion";
import { InstallKalupi } from "@/components/install-kalupi";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { summarizeBudget } from "@/lib/finance/budget";
import { formatPeso } from "@/lib/money";
import "./landing.css";

export const metadata: Metadata = {
  title: "Kalupi | Everyday spending, savings, and shared expenses",
  description: "Track spending, see what’s safe to spend, and split expenses with Kalupi. Install it on Android or iPhone.",
};

const sampleBudget = summarizeBudget(
  [],
  [],
  [{ type: "expense", amount: 540000, category_id: "groceries" }],
  1200000,
);

export default function LandingPage() {
  return (
    <div className="landing-landing">
      <header className="landing-header">
        <Link href="/" aria-label="Kalupi home"><Logo className="h-7" priority /></Link>
        <Link href="/login" className={buttonVariants({ variant: "outline", size: "lg" })}>Log in</Link>
      </header>

      <main>
        <section className="landing-hero">
          <div className="landing-intro">
            <h1>Know what’s safe to spend</h1>
            <p>Log purchases, plan for upcoming bills, and keep track of who owes what. Kalupi keeps it all in one place.</p>
            <div className="landing-actions">
              <InstallKalupi />
              <Link href="/login" className={buttonVariants({ variant: "outline", size: "lg" })}>
                Log in <ArrowUpRight aria-hidden />
              </Link>
            </div>
          </div>

          <div className="landing-stage">
            <LandingPreviewMotion>
              <div className="landing-preview-title">
                <h2>Dashboard</h2>
                <span>Sample data</span>
              </div>
              <Card>
                <CardContent className="flex flex-col gap-1">
                  <span className="text-sm text-muted-foreground">Total balance</span>
                  <strong className="text-3xl font-semibold tracking-tight tabular-nums">{formatPeso(1845000, { whole: true })}</strong>
                  <span className="text-xs text-muted-foreground">3 accounts</span>
                </CardContent>
              </Card>
              <Card data-preview-budget>
                <CardContent>
                  <BudgetDial budget={sampleBudget} today="2026-11-16" committed={180000} showEdit={false} />
                </CardContent>
              </Card>
              <Card>
                <CardContent>
                  <span className="flex items-center gap-2 text-sm font-semibold"><Plus className="size-4 text-primary" aria-hidden /> Quick Add</span>
                  <ul className="landing-presets">
                    <li><Coffee aria-hidden /> Coffee</li>
                    <li><Bus aria-hidden /> Transit</li>
                    <li><ShoppingBasket aria-hidden /> Groceries</li>
                  </ul>
                </CardContent>
              </Card>
            </LandingPreviewMotion>
          </div>
        </section>

        <section className="landing-workflows" aria-labelledby="everyday">
          <h2 id="everyday">Keep up with everyday spending</h2>
          <dl>
            <div>
              <dt><Plus aria-hidden /> Quick Add</dt>
              <dd>Save presets for everyday purchases and log them in a few taps.</dd>
            </div>
            <div>
              <dt><ShoppingBasket aria-hidden /> Safe to spend</dt>
              <dd>See what’s left in your budget after setting aside money for upcoming bills.</dd>
            </div>
            <div>
              <dt><HandCoins aria-hidden /> Shared expenses</dt>
              <dd>Split a bill, record partial paybacks, and see what each person still owes.</dd>
            </div>
          </dl>
        </section>

        <section className="landing-install" id="install" aria-labelledby="install-title" tabIndex={-1}>
          <div>
            <Smartphone className="mb-4 size-7 text-primary" aria-hidden />
            <h2 id="install-title">Install Kalupi on your phone</h2>
            <p>Open Kalupi from your Home Screen. After setup, you can log expenses offline and sync when you reconnect.</p>
          </div>
          <div className="landing-steps">
            <div>
              <h3><span className="landing-platform-logo landing-platform-android" aria-hidden="true" /> Android</h3>
              <p>Open this page in Chrome. From the menu, choose <strong>Install and create shortcut</strong> or <strong>Add to Home screen</strong>, then tap <strong>Install</strong> when offered.</p>
            </div>
            <div>
              <h3><span className="landing-platform-logo landing-platform-apple" aria-hidden="true" /> iPhone</h3>
              <p>Open this page in Safari. Tap <strong>Share</strong>, then <strong>Add to Home Screen</strong>. Turn on <strong>Open as Web App</strong> if shown, then tap <strong>Add</strong>.</p>
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <Link href="/" aria-label="Kalupi home"><Logo className="h-6" /></Link>
        <Link href="/login" className={buttonVariants({ variant: "link", size: "lg" })}>Log in <ArrowUpRight aria-hidden /></Link>
      </footer>
    </div>
  );
}
