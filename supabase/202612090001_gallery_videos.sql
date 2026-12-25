begin;

create table public.gallery_videos (
    id uuid primary key default gen_random_uuid(),
    youtube_id text not null check (youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
    title text not null check (char_length(trim(title)) between 1 and 160),
    description text not null default '' check (char_length(description)<=2000),
    category text not null check (category in (
        'rallycross','stage-rally','testing','behind-scenes','build','other'
    )),
    event_date date,
    sort_order integer not null default 0 check (sort_order between 0 and 999999),
    published boolean not null default false,
    featured boolean not null default false,
    created_at timestamptz not null default now()
);

alter table public.gallery_videos enable row level security;

revoke all on public.gallery_videos from anon, authenticated;

grant select on public.gallery_videos to anon, authenticated;
grant insert, update, delete on public.gallery_videos to authenticated;

create policy videos_public_read
on public.gallery_videos for select
to anon, authenticated
using (published);

create policy videos_admin_manage
on public.gallery_videos for all
to authenticated
using (public.ssm_role() = 'admin')
with check (public.ssm_role() = 'admin');

commit;