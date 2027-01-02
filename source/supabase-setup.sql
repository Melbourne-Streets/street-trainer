-- Melbourne Street Trainer: database setup for Supabase.
-- Paste this whole file into Supabase > SQL Editor > New query, then press Run.
-- It is safe to run more than once.

-- One row per answer. cid is made by the app, so a retried upload never doubles up.
create table if not exists public.attempts (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  cid     text not null check (char_length(cid) between 1 and 64),
  t       bigint not null,                                  -- time answered (ms since 1970)
  lvl     smallint not null check (lvl between 1 and 9),
  kind    text not null check (kind in ('s','l','n','f','r')), -- street, landmark, street number, find the street, tracks and dead ends
  key     text not null check (char_length(key) <= 200),
  res     text not null check (res in ('c','p','i')),        -- correct, needs practice, incorrect
  typed   text not null default '' check (char_length(typed) <= 200),
  primary key (user_id, cid)
);

-- One row per play session (the score shown in History > Sessions).
create table if not exists public.sessions (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id      text not null check (char_length(id) between 1 and 64),
  lvl     smallint not null check (lvl between 1 and 9),
  mode    text not null check (mode in ('free','practice','landmarks','numbers','find','rules','quick')),
  start_t bigint not null,
  end_t   bigint not null,
  c int not null default 0 check (c >= 0),
  p int not null default 0 check (p >= 0),
  i int not null default 0 check (i >= 0),
  primary key (user_id, id)
);

create index if not exists attempts_user_t on public.attempts (user_id, t, cid);

-- Each person can only ever see and change their own rows.
alter table public.attempts enable row level security;
alter table public.sessions enable row level security;

drop policy if exists "own attempts read"   on public.attempts;
drop policy if exists "own attempts add"    on public.attempts;
drop policy if exists "own attempts delete" on public.attempts;
create policy "own attempts read"   on public.attempts for select to authenticated using (user_id = (select auth.uid()));
create policy "own attempts add"    on public.attempts for insert to authenticated with check (user_id = (select auth.uid()));
create policy "own attempts delete" on public.attempts for delete to authenticated using (user_id = (select auth.uid()));

drop policy if exists "own sessions read"   on public.sessions;
drop policy if exists "own sessions add"    on public.sessions;
drop policy if exists "own sessions update" on public.sessions;
drop policy if exists "own sessions delete" on public.sessions;
create policy "own sessions read"   on public.sessions for select to authenticated using (user_id = (select auth.uid()));
create policy "own sessions add"    on public.sessions for insert to authenticated with check (user_id = (select auth.uid()));
create policy "own sessions update" on public.sessions for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own sessions delete" on public.sessions for delete to authenticated using (user_id = (select auth.uid()));

-- Signed-in users get exactly what the policies above allow; signed-out visitors get nothing.
revoke all on public.attempts, public.sessions from anon;
grant select, insert, delete on public.attempts to authenticated;
grant select, insert, update, delete on public.sessions to authenticated;

-- Keep-alive: a tiny function the GitHub keep-alive job calls every 2 days so the free project never pauses.
-- It reads nothing from anyone's history.
create or replace function public.keepalive() returns timestamptz language sql stable as $$ select now() $$;
revoke all on function public.keepalive() from public;
grant execute on function public.keepalive() to anon, authenticated;

-- Quick test (added 2026-12): lets sessions be saved with mode 'quick'. Safe to run again.
alter table public.sessions drop constraint if exists sessions_mode_check;
alter table public.sessions add constraint sessions_mode_check check (mode in ('free','practice','landmarks','numbers','find','rules','quick'));
-- Landmark practice and Find the street (added 2026-12, only needed if accounts are switched back on).
alter table public.attempts drop constraint if exists attempts_kind_check;
alter table public.attempts add constraint attempts_kind_check check (kind in ('s','l','n','f','r'));

-- Feedback (added 2026-12): the in-game Feedback button saves messages here.
-- Anyone playing can send feedback, but nobody can read it through the app: read it in Supabase > Table Editor > feedback.
create table if not exists public.feedback (
  id         text primary key check (char_length(id) between 1 and 64),
  created_at timestamptz not null default now(),
  user_id    uuid default auth.uid() references auth.users(id) on delete set null,
  name       text not null default '' check (char_length(name) <= 60),
  email      text not null default '' check (char_length(email) <= 254),
  message    text not null check (char_length(message) between 1 and 2000),
  place      text not null default '' check (char_length(place) <= 200),
  ua         text not null default '' check (char_length(ua) <= 300)
);
alter table public.feedback enable row level security;
drop policy if exists "anyone can send feedback" on public.feedback;
create policy "anyone can send feedback" on public.feedback for insert to anon, authenticated
  with check (user_id is not distinct from (select auth.uid()));
revoke all on public.feedback from anon, authenticated;
grant insert on public.feedback to anon, authenticated;

-- Government emails (added 2026-12): accounts can't use a .gov or .gov.au address (or any subdomain of one,
-- like police.vic.gov.au), either when signing up or when changing the account's email. Safe to run again.
create or replace function public.refuse_gov_email() returns trigger language plpgsql security definer set search_path = '' as $$
declare e text;
begin
  -- only look at addresses that are new (so ordinary log-ins never touch this)
  if tg_op = 'UPDATE' and new.email is not distinct from old.email
     and (to_jsonb(new) ->> 'email_change') is not distinct from (to_jsonb(old) ->> 'email_change') then
    return new;
  end if;
  foreach e in array array[new.email, to_jsonb(new) ->> 'email_change'] loop
    if e is not null and lower(rtrim(split_part(e, '@', 2), '.')) ~ '(^|\.)gov(\.au)?$' then
      raise exception 'Government email addresses (.gov, .gov.au) cannot be used for this game.' using errcode = 'P0001';
    end if;
  end loop;
  return new;
end $$;
drop trigger if exists refuse_gov_email on auth.users;
create trigger refuse_gov_email before insert or update on auth.users
  for each row execute function public.refuse_gov_email();
