# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Kalupi is a personal finance app. The current app was built for two users. The redesign should serve people who sign up on their own to manage everyday spending, savings, and shared expenses.

## Product Purpose

Make it easy to log a purchase, see how much is safe to spend, and track who owes what after a shared expense. All three are core workflows.

## Operating Context

Kalupi is an installable web app. People can view and edit their finances offline. Changes sync across devices when a connection returns.

## Capabilities and Constraints

- Quick Add and presets help users record recurring expenses. The dashboard shows balances, upcoming bills, and a safe-to-spend amount.
- Settle-up trackers record shared bills, each person's share, and full or partial paybacks. Paybacks move money between balances without counting as income or spending.
- Vercel hosts the app. Supabase provides authentication and Postgres. The app already has email/password sign-in, password reset, and email confirmation flows. Google sign-in is planned.

## Product Principles

- Make common expenses quick to record.
- Show what is safe to spend with upcoming bills in view.
- Keep each person's share and remaining paybacks clear.
- Support everyday finance tasks through interruptions in connectivity.
