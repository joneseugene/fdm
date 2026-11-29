-- Who did what, and when: powers the admin dashboards (oversight by period).
-- Written only by the server (service role); RLS on with no policies.

create table if not exists public.activity_log (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  actor_id    uuid references public.users (id) on delete set null,
  action      text not null,
  -- The page section a content action was about (hero, live, …).
  section     text,
  -- The account a user action was about (invited, blocked, …).
  subject_id  uuid references public.users (id) on delete set null,
  meta        jsonb not null default '{}'::jsonb
);

create index if not exists activity_log_created_at_idx on public.activity_log (created_at desc);
create index if not exists activity_log_actor_idx on public.activity_log (actor_id, created_at desc);

alter table public.activity_log enable row level security;

-- Dashboards count messages by day.
create index if not exists contact_messages_created_at_idx on public.contact_messages (created_at desc);

-- One-time backfill from what the database already knows, so dashboards
-- start with history. Only runs while the log is still empty.
do $$
begin
  if not exists (select 1 from public.activity_log) then
    insert into public.activity_log (created_at, actor_id, action, section)
      select updated_at, updated_by, 'content.published', key from public.site_sections where updated_by is not null;
    insert into public.activity_log (created_at, actor_id, action, section)
      select updated_at, updated_by, case when status = 'in_review' then 'content.submitted' else 'content.draft_saved' end, key
      from public.section_drafts;
    insert into public.activity_log (created_at, actor_id, action)
      select last_login_at, id, 'auth.signed_in' from public.users where last_login_at is not null and deleted_at is null;
    insert into public.activity_log (created_at, actor_id, action, subject_id)
      select created_at, null, 'user.invited', id from public.users where deleted_at is null;
  end if;
end $$;
