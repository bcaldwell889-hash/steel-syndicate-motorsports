begin;
-- Requires the existing v4.1 public.ssm_role() function.
create table public.paddock_posts (
 id uuid primary key default gen_random_uuid(),
 created_at timestamptz not null default now(),
 name text not null check (char_length(btrim(name)) between 1 and 60),
 kind text not null check (kind in ('wall','question')),
 body text not null check (char_length(btrim(body)) between 1 and 600 and (kind <> 'wall' or char_length(body)<=240)),
 style integer not null default 0 check (style between 0 and 3),
 ink integer not null default 0 check (ink between 0 and 3),
 status text not null default 'pending' check (status in ('pending','approved','rejected')),
 featured boolean not null default false check (not featured or (status='approved' and kind='wall')),
 reply text not null default '' check (char_length(reply)<=2000 and (kind='question' or reply=''))
);
alter table public.paddock_posts enable row level security;
revoke all on public.paddock_posts from public, anon, authenticated;
grant select on public.paddock_posts to anon, authenticated;
grant insert (name,kind,body,style,ink) on public.paddock_posts to anon, authenticated;
grant update (status,featured,reply) on public.paddock_posts to authenticated;
grant delete on public.paddock_posts to authenticated;
create policy paddock_public_read on public.paddock_posts for select to anon, authenticated using (status='approved');
create policy paddock_submit on public.paddock_posts for insert to anon, authenticated with check (status='pending' and not featured and reply='');
create policy paddock_admin_read on public.paddock_posts for select to authenticated using (public.ssm_role() = 'admin');
create policy paddock_admin_update on public.paddock_posts for update to authenticated using (public.ssm_role() = 'admin') with check (public.ssm_role() = 'admin');
create policy paddock_admin_delete on public.paddock_posts for delete to authenticated using (public.ssm_role() = 'admin');
create index paddock_status_created on public.paddock_posts(status,created_at desc);
commit;
