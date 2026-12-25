begin;

create table public.site_analytics_sessions (
    session_id uuid primary key,
    visitor_id uuid not null,
    first_seen timestamptz not null default now(),
    last_seen timestamptz not null default now(),
    referrer text not null check (referrer ~ '^[a-z0-9.-]{1,128}$'),
    device text not null check (device in ('desktop','mobile','tablet'))
);

create table public.site_analytics_events (
    id bigint generated always as identity primary key,
    session_id uuid not null references public.site_analytics_sessions(session_id) on delete cascade,
    event_type text not null check (event_type in ('page_view','video_open','paddock_submit')),
    page text not null check (page in ('/','/build','/competition','/about','/paddock')),
    recorded_at timestamptz not null default now()
);

create index analytics_events_time
on public.site_analytics_events(recorded_at);

create index analytics_events_session_time
on public.site_analytics_events(session_id,recorded_at);

create index analytics_sessions_visitor
on public.site_analytics_sessions(visitor_id);

alter table public.site_analytics_sessions enable row level security;
alter table public.site_analytics_events enable row level security;

revoke all on public.site_analytics_sessions,
public.site_analytics_events from public, anon, authenticated;

create function public.record_site_analytics(
    p_visitor_id uuid,
    p_session_id uuid,
    p_event text,
    p_page text,
    p_referrer text,
    p_device text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_id uuid;
    v_now timestamptz := now();
begin
    if p_visitor_id is null or p_session_id is null or
       p_event is null or p_event not in ('page_view','heartbeat','video_open','paddock_submit') or
       p_page is null or p_page not in ('/','/build','/competition','/about','/paddock') or
       p_referrer is null or p_referrer !~ '^[a-z0-9.-]{1,128}$' or
       (p_referrer not in ('direct','other') and p_referrer !~ '[.][a-z]{2,}$') or
       p_device is null or p_device not in ('desktop','mobile','tablet') then
        return;
    end if;

    if (p_event='video_open' and p_page<>'/competition') or
       (p_event='paddock_submit' and p_page<>'/paddock') then
        return;
    end if;

    if p_event='heartbeat' then
        update public.site_analytics_sessions
        set last_seen=greatest(last_seen,v_now)
        where session_id=p_session_id
          and visitor_id=p_visitor_id
          and last_seen<v_now-interval '20 seconds';

        return;
    end if;

    insert into public.site_analytics_sessions as s(
        session_id,visitor_id,referrer,device
    )
    values(
        p_session_id,p_visitor_id,p_referrer,p_device
    )
    on conflict(session_id)
    do update set last_seen=greatest(s.last_seen,v_now)
    where s.visitor_id=excluded.visitor_id
    returning session_id into v_id;

    if v_id is null then return; end if;

    if exists(
        select 1 from public.site_analytics_events e
        where e.session_id=v_id
          and e.event_type=p_event
          and e.page=p_page
          and e.recorded_at>v_now-interval '2 seconds'
    ) then
        return;
    end if;

    insert into public.site_analytics_events(
        session_id,event_type,page
    )
    values(v_id,p_event,p_page);
end;
$$;

revoke all on function public.record_site_analytics(
    uuid,uuid,text,text,text,text
) from public, anon, authenticated;

grant execute on function public.record_site_analytics(
    uuid,uuid,text,text,text,text
) to anon, authenticated;

create function public.get_site_analytics(p_days integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
    v_start timestamptz;
    v_result jsonb;
begin
    if coalesce(public.ssm_role()::text,'')<>'admin' then
        raise exception 'Administrator access required'
        using errcode='42501';
    end if;

    if p_days is null or p_days not in (7,30,90) then
        raise exception 'Choose 7, 30 or 90 days';
    end if;

    v_start:=((now() at time zone 'UTC')::date-(p_days-1))::timestamp
        at time zone 'UTC';

    with events as (
        select e.*,s.visitor_id
        from public.site_analytics_events e
        join public.site_analytics_sessions s using(session_id)
        where e.recorded_at>=v_start
    ),
    views as (
        select * from events where event_type='page_view'
    ),
    active_sessions as (
        select s.* from public.site_analytics_sessions s
        where s.session_id in (select session_id from views)
    ),
    visitors as (
        select distinct visitor_id from active_sessions
    ),
    returning_visitors as (
        select s.visitor_id
        from public.site_analytics_sessions s
        join visitors v using(visitor_id)
        group by s.visitor_id
        having count(*)>1
    ),
    daily as (
        select
            (recorded_at at time zone 'UTC')::date as day,
            count(*) as views,
            count(distinct visitor_id) as visitors
        from views
        group by 1
    ),
    days as (
        select (v_start at time zone 'UTC')::date+i as day
        from generate_series(0,p_days-1) as g(i)
    )
    select jsonb_build_object(
        'stats',jsonb_build_object(
            'visitors',(select count(*) from visitors),
            'views',(select count(*) from views),
            'sessions',(select count(*) from active_sessions),
            'returning',(select count(*) from returning_visitors),
            'avg_seconds',(
                select coalesce(
                    round(avg(extract(epoch from last_seen-first_seen))),0
                )
                from active_sessions
            ),
            'video_opens',(
                select count(*) from events where event_type='video_open'
            ),
            'paddock_submissions',(
                select count(*) from events where event_type='paddock_submit'
            )
        ),
        'daily',(
            select jsonb_agg(
                jsonb_build_object(
                    'date',d.day,
                    'views',coalesce(a.views,0),
                    'visitors',coalesce(a.visitors,0)
                ) order by d.day
            )
            from days d left join daily a using(day)
        ),
        'pages',coalesce((
            select jsonb_agg(q order by q.count desc,q.label)
            from (
                select page as label,count(*) from views group by page
            ) q
        ),'[]'::jsonb),
        'sources',coalesce((
            select jsonb_agg(q order by q.count desc,q.label)
            from (
                select referrer as label,count(*) from active_sessions
                group by referrer order by count(*) desc,referrer limit 20
            ) q
        ),'[]'::jsonb),
        'devices',coalesce((
            select jsonb_agg(q order by q.count desc,q.label)
            from (
                select device as label,count(*) from active_sessions
                group by device
            ) q
        ),'[]'::jsonb)
    ) into v_result;

    return v_result;
end;
$$;

revoke all on function public.get_site_analytics(integer)
from public, anon, authenticated;

grant execute on function public.get_site_analytics(integer)
to authenticated;

commit;