-- Version 1.0.7: Utang trackers, tracker-only mode (no main ledger impact), and shared Event Expenses trackers.
-- Run after 20261029000000_v1_0_4_bills.sql.

-- ---------------------------------------------------------------------------
-- 1. Trackers: add 'utang' kind, record_in_ledger toggle, and utang metadata
-- ---------------------------------------------------------------------------
alter table public.trackers
  drop constraint if exists trackers_kind_check,
  add constraint trackers_kind_check check (kind in ('goal', 'split', 'utang'));

alter table public.trackers
  add column if not exists record_in_ledger boolean not null default true,
  add column if not exists utang_direction text check (utang_direction is null or utang_direction in ('lent', 'borrowed')),
  add column if not exists utang_person text check (utang_person is null or char_length(utang_person) between 1 and 60);

-- ---------------------------------------------------------------------------
-- 2. Invites: allow sharing 'split' (Event Expenses) trackers as well as 'goal'
-- ---------------------------------------------------------------------------
drop policy if exists "Invites: members create" on public.tracker_invites;

create policy "Invites: members create" on public.tracker_invites
  for insert to authenticated
  with check (
    invited_by = (select auth.uid())
    and private.is_tracker_member(tracker_id)
    and exists (select 1 from public.trackers t where t.id = tracker_id and t.kind in ('goal', 'split'))
    and accepted_by is null and accepted_at is null and revoked_at is null
  );

-- ---------------------------------------------------------------------------
-- 3. Shared Event Expenses: allow tracker members to read/write split_people and split_shares
-- ---------------------------------------------------------------------------
alter table public.split_people
  add column if not exists member_user_id uuid references public.profiles (id) on delete set null;

drop policy if exists "Own split people: read" on public.split_people;
drop policy if exists "Own split people: add" on public.split_people;
drop policy if exists "Own split people: update" on public.split_people;

create policy "Tracker members: read split people" on public.split_people
  for select to authenticated
  using (private.is_tracker_member(tracker_id));

create policy "Tracker members: add split people" on public.split_people
  for insert to authenticated
  with check (user_id = (select auth.uid()) and private.is_tracker_member(tracker_id));

create policy "Tracker members: update split people" on public.split_people
  for update to authenticated
  using (private.is_tracker_member(tracker_id))
  with check (private.is_tracker_member(tracker_id));

alter table public.split_shares
  add column if not exists paid_by_user_id uuid references public.profiles (id) on delete set null;

alter table public.split_shares
  drop constraint if exists split_shares_check,
  add constraint split_shares_check check (transaction_id is null or category_id is null);

drop policy if exists "Own split shares: read" on public.split_shares;
drop policy if exists "Own split shares: add" on public.split_shares;
drop policy if exists "Own split shares: update" on public.split_shares;

create policy "Tracker members: read split shares" on public.split_shares
  for select to authenticated
  using (private.is_tracker_member(tracker_id));

create policy "Tracker members: add split shares" on public.split_shares
  for insert to authenticated
  with check (user_id = (select auth.uid()) and private.is_tracker_member(tracker_id));

create policy "Tracker members: update split shares" on public.split_shares
  for update to authenticated
  using (private.is_tracker_member(tracker_id))
  with check (private.is_tracker_member(tracker_id));

-- ---------------------------------------------------------------------------
-- 4. Tracker-only entries (for Goal & Utang trackers when record_in_ledger = false)
-- ---------------------------------------------------------------------------
create table if not exists public.tracker_entries (
  id           uuid primary key default gen_random_uuid(),
  tracker_id   uuid not null references public.trackers (id) on delete cascade,
  user_id      uuid not null references public.profiles (id) on delete cascade,
  type         text not null check (type in ('contribution', 'withdrawal', 'settle_in', 'settle_out')),
  amount       bigint not null check (amount > 0),
  occurred_on  date not null,
  note         text check (note is null or char_length(note) <= 200),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  deleted_at   timestamptz
);

create index if not exists tracker_entries_tracker_id_idx on public.tracker_entries (tracker_id);
create index if not exists tracker_entries_user_updated_at_idx on public.tracker_entries (user_id, updated_at);

alter table public.tracker_entries enable row level security;

create trigger set_updated_at before update on public.tracker_entries
  for each row execute function private.set_updated_at();

create policy "Tracker members: read tracker entries" on public.tracker_entries
  for select to authenticated
  using (private.is_tracker_member(tracker_id));

create policy "Tracker members: add tracker entries" on public.tracker_entries
  for insert to authenticated
  with check (user_id = (select auth.uid()) and private.is_tracker_member(tracker_id));

create policy "Own tracker entries: update" on public.tracker_entries
  for update to authenticated
  using (user_id = (select auth.uid()) and private.is_tracker_member(tracker_id))
  with check (user_id = (select auth.uid()) and private.is_tracker_member(tracker_id));
