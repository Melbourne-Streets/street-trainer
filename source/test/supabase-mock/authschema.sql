create table auth.users(id uuid primary key, email text unique, encrypted_password text, raw_user_meta_data jsonb default '{}', created_at timestamptz default now());
-- same definition Supabase uses
create or replace function auth.uid() returns uuid language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claim.sub', true), ''),(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'))::uuid $$;
grant usage on schema auth to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated;
