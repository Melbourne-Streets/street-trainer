Local stand-in for Supabase used by test/cloud.js.
Real Postgres 16 + real PostgREST 12.2.3 (same RLS policies as ../../supabase-setup.sql); gateway.js imitates Supabase Auth's endpoints and error shapes.
1. initdb, start postgres on port 54322; psql -f roles.sql; psql -f authschema.sql; psql -f ../../supabase-setup.sql
2. postgrest pgrst.conf     3. npm i pg && node gateway.js   (writes anon.key)
4. serve ../../../site with config.js -> {supabaseUrl:'http://127.0.0.1:8000', supabaseAnonKey:<anon.key>}
5. node ../cloud.js http://127.0.0.1:8080/ http://127.0.0.1:8000 <shotdir> [mobile]
