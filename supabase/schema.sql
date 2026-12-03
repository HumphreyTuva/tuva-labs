create table if not exists projects(
  slug text primary key, title text not null, description text default '',
  languages text[] default '{}', status text, live_url text, repo_url text, image_url text,
  pushed_at timestamptz, featured boolean default false, sort int default 100,
  source text default 'github', overrides text[] default '{}', updated_at timestamptz default now());
alter table projects enable row level security;
create policy "public read" on projects for select using (true);

-- API access (needed when "Grant API access to new tables automatically" is off)
grant usage on schema public to anon, authenticated, service_role;
grant select on public.projects to anon, authenticated;
grant all on public.projects to service_role;
