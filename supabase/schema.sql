-- =============================================================================
-- INSPIRE FACEBOOK — Supabase PostgreSQL Schema, RLS & Private Storage
-- Derived from 5-BACKEND-SCHEMA.md (Part A + Part B)
-- Run once in Supabase Dashboard > SQL Editor on a fresh project.
-- Turn OFF public sign-ups under Authentication > Sign In / Providers > Email.
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. PROFILES (Part A + profile_photo, title, phone)
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  member_no int generated always as identity,
  full_name text not null,
  email text not null,
  role text not null default 'member' check (role in ('admin', 'member')),
  status text not null default 'active' check (status in ('active', 'inactive')),
  title text not null default '',
  phone text not null default '',
  profile_photo_path text,
  must_set_password boolean not null default false,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 2. COUNT VALIDATION HELPER (Part A)
-- -----------------------------------------------------------------------------
create or replace function public.valid_counts(c jsonb)
returns boolean language sql immutable as $$
  select jsonb_typeof(c) = 'object'
    and not exists (
      select 1 from jsonb_each(c)
      where value::text !~ '^[0-9]{1,6}$'
    );
$$;

-- -----------------------------------------------------------------------------
-- 3. DAILY REPORTS (Part A + break_minutes, other_tasks, target_completion, reviewed_*)
-- -----------------------------------------------------------------------------
create table if not exists public.daily_reports (
  id uuid primary key default gen_random_uuid(),
  report_code text not null default '',
  member_id uuid not null references public.profiles(id) on delete cascade,
  report_date date not null,
  status text not null default 'draft' check (status in (
    'draft', 'submitted', 'under_review', 'approved', 'changes_requested'
  )),
  counts jsonb not null default '{}'::jsonb check (public.valid_counts(counts)),
  working_hours numeric(4,2) not null default 0 check (working_hours between 0 and 24),
  break_minutes int not null default 0 check (break_minutes between 0 and 720),
  work_description text not null default '',
  other_tasks text not null default '',
  challenges text not null default '',
  next_day_plan text not null default '',
  notes text not null default '',
  feedback text,
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  target_completion numeric(6,1) not null default 0,
  png_path text,
  png_generated_at timestamptz,
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (member_id, report_date)
);
create index if not exists idx_daily_reports_date on public.daily_reports (report_date desc);
create index if not exists idx_daily_reports_member on public.daily_reports (member_id, report_date desc);

-- -----------------------------------------------------------------------------
-- 4. REPORT REVISIONS (Part A)
-- -----------------------------------------------------------------------------
create table if not exists public.report_revisions (
  id bigint generated always as identity primary key,
  report_id uuid not null references public.daily_reports(id) on delete cascade,
  actor_id uuid references public.profiles(id),
  actor_name text not null default '',
  action text not null default 'Updated report',
  old_data jsonb not null,
  new_status text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists idx_revisions_report on public.report_revisions (report_id, created_at desc);

-- -----------------------------------------------------------------------------
-- 5. PART B TABLES (ALL WITH RLS)
-- -----------------------------------------------------------------------------
create table if not exists public.report_attachments (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.daily_reports(id) on delete cascade,
  kind text not null default 'link' check (kind in ('image', 'video', 'link')),
  file_path text,
  url text not null default '',
  file_type text not null default '',
  original_filename text not null,
  size_bytes bigint not null default 0 check (size_bytes >= 0),
  created_at timestamptz not null default now()
);
create index if not exists idx_attachments_report on public.report_attachments (report_id);

create table if not exists public.report_reviews (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.daily_reports(id) on delete cascade,
  admin_id uuid not null references public.profiles(id),
  status text not null check (status in ('under_review', 'approved', 'changes_requested')),
  feedback text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists idx_reviews_report on public.report_reviews (report_id);

create table if not exists public.portfolio_items (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.profiles(id) on delete cascade,
  project_name text not null,
  description text not null default '',
  category text not null default 'Video & Reels',
  thumbnail_path text not null default '',
  video_url text not null default '',
  post_url text not null default '',
  image_paths text[] not null default '{}',
  completion_date date not null default (now() at time zone 'Asia/Karachi')::date,
  skills text[] not null default '{}',
  status text not null default 'published' check (status in ('draft', 'published', 'featured')),
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_portfolio_member on public.portfolio_items (member_id);

create table if not exists public.daily_targets (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.profiles(id) on delete cascade,
  activity_type text not null,
  target_count int not null default 0 check (target_count >= 0),
  effective_date date not null default (now() at time zone 'Asia/Karachi')::date,
  created_at timestamptz not null default now(),
  unique (member_id, activity_type, effective_date)
);

create table if not exists public.scoring_weights (
  id uuid primary key default gen_random_uuid(),
  activity_type text not null unique,
  weight numeric(6,2) not null default 1 check (weight >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  message text not null,
  category text not null default 'review',
  related_route text,
  related_id text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists idx_notifications_user on public.notifications (user_id, created_at desc);

create table if not exists public.facebook_connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  connection_status text not null default 'disconnected' check (connection_status in ('disconnected', 'pending_approval', 'connected', 'error')),
  encrypted_token_reference text,
  connected_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.connected_facebook_pages (
  id uuid primary key default gen_random_uuid(),
  connection_id uuid references public.facebook_connections(id) on delete set null,
  page_id text not null unique,
  page_name text not null,
  category text not null default 'Media / Content',
  assigned_member_id uuid references public.profiles(id) on delete set null,
  sync_status text not null default 'pending_approval' check (sync_status in ('disconnected', 'pending_approval', 'error')),
  last_synced_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  actor_name text not null default '',
  action text not null,
  entity_type text not null,
  entity_id text not null,
  details text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists idx_audit_logs_created on public.audit_logs (created_at desc);

create table if not exists public.workspace_settings (
  id int primary key check (id = 1),
  organization_name text not null default 'INSPIRE FACEBOOK',
  tagline text not null default 'CREATE • TRACK • GROW',
  logo_url text not null default '',
  logo_path text,
  timezone text not null default 'Asia/Karachi',
  max_image_mb int not null default 5 check (max_image_mb between 1 and 25),
  max_video_mb int not null default 50 check (max_video_mb between 5 and 500),
  allow_edit_while_submitted boolean not null default true,
  max_backdate_days int not null default 0 check (max_backdate_days between 0 and 365),
  report_form_fields jsonb not null default '[]'::jsonb,
  meta_app_connected boolean not null default false,
  updated_at timestamptz not null default now()
);

-- Safe migrations for existing installations
alter table public.workspace_settings add column if not exists logo_url text not null default '';
alter table public.workspace_settings add column if not exists logo_path text;
alter table public.workspace_settings add column if not exists report_form_fields jsonb not null default '[]'::jsonb;

insert into public.workspace_settings (id) values (1) on conflict (id) do nothing;

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 2 and 160),
  message text not null check (char_length(trim(message)) between 2 and 4000),
  priority text not null default 'normal' check (priority in ('normal', 'important', 'urgent')),
  target_audience text not null default 'all' check (target_audience in ('all', 'members', 'admins')),
  is_pinned boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_announcements_created on public.announcements (is_pinned desc, created_at desc);

-- Seed default scoring weights (configuration constants, not sample work data)
insert into public.scoring_weights (activity_type, weight) values
  ('videosEdited', 10),
  ('reelsCreated', 8),
  ('videosUploaded', 4),
  ('textPosts', 3),
  ('imagePosts', 5),
  ('scheduledPosts', 2),
  ('groupShares', 1),
  ('pageShares', 1.5),
  ('storyShares', 1),
  ('commentsReplied', 0.5),
  ('messagesReplied', 0.8),
  ('thumbnailsDesigned', 6)
on conflict (activity_type) do nothing;

-- -----------------------------------------------------------------------------
-- 6. SECURITY DEFINER HELPERS & TRIGGERS (Part A)
-- -----------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and status = 'active'
  );
$$;

create or replace function public.is_active()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and status = 'active'
  );
$$;

create or replace function public.new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(nullif(new.raw_user_meta_data->>'full_name', ''), split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_new_user on auth.users;
create trigger on_new_user after insert on auth.users
for each row execute function public.new_user();

create or replace function public.guard_profile()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- Prevent non-admins from escalating role, changing status, email, or member_no
  if tg_op = 'UPDATE' and not public.is_admin() and auth.role() = 'authenticated' then
    new.role := old.role;
    new.status := old.status;
    new.email := old.email;
  end if;
  -- Prevent active admins from accidentally locking themselves out
  if tg_op = 'UPDATE' and auth.uid() = old.id and old.role = 'admin' and auth.role() = 'authenticated' then
    if new.role <> 'admin' then
      raise exception 'Admins cannot remove their own admin role';
    end if;
    if new.status <> 'active' then
      raise exception 'Admins cannot deactivate their own account';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists guard_profile on public.profiles;
create trigger guard_profile before update on public.profiles
for each row execute function public.guard_profile();

create or replace function public.guard_report()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  m_no int;
  actor_full_name text;
begin
  new.updated_at := now();
  select member_no into m_no from public.profiles where id = new.member_id;
  if coalesce(new.report_code, '') = '' then
    new.report_code := 'IF-' || to_char(new.report_date, 'YYYYMMDD') || '-M' || lpad(coalesce(m_no, 0)::text, 2, '0');
  end if;

  if tg_op = 'UPDATE' then
    new.member_id := old.member_id;
    new.report_date := old.report_date;
    new.submitted_at := old.submitted_at;

    if not public.is_admin() then
      new.feedback := old.feedback;
      new.reviewed_by := old.reviewed_by;
      new.reviewed_at := old.reviewed_at;
    end if;

    if (to_jsonb(old) - 'png_path' - 'png_generated_at' - 'updated_at')
       <> (to_jsonb(new) - 'png_path' - 'png_generated_at' - 'updated_at') then
      select full_name into actor_full_name from public.profiles where id = auth.uid();
      insert into public.report_revisions (report_id, actor_id, actor_name, action, old_data, new_status)
      values (
        old.id,
        auth.uid(),
        coalesce(actor_full_name, 'System'),
        case
          when new.status <> old.status then 'Changed status to ' || new.status
          when new.status = 'submitted' then 'Updated & submitted'
          else 'Updated draft'
        end,
        to_jsonb(old),
        new.status
      );
    end if;

    if new.status = 'submitted' and old.status <> 'submitted' then
      new.submitted_at := now();
    end if;

    if public.is_admin() and new.status in ('under_review', 'approved', 'changes_requested')
       and (new.status <> old.status or new.feedback is distinct from old.feedback) then
      new.reviewed_by := auth.uid();
      new.reviewed_at := now();
    end if;
  else
    new.feedback := null;
    new.reviewed_by := null;
    new.reviewed_at := null;
    new.submitted_at := case when new.status = 'submitted' then now() end;
    if new.report_date > (now() at time zone coalesce((select timezone from public.workspace_settings where id = 1), 'Asia/Karachi'))::date then
      raise exception 'Report date cannot be in the future';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists guard_report on public.daily_reports;
create trigger guard_report before insert or update on public.daily_reports
for each row execute function public.guard_report();

-- Notify admins when a report is submitted, and notify owner when admin reviews
create or replace function public.notify_report_events()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  member_name text;
  admin_row record;
begin
  select full_name into member_name from public.profiles where id = new.member_id;

  if (tg_op = 'INSERT' and new.status = 'submitted')
     or (tg_op = 'UPDATE' and new.status = 'submitted' and old.status <> 'submitted') then
    for admin_row in
      select id from public.profiles where role = 'admin' and status = 'active'
    loop
      insert into public.notifications (user_id, title, message, category, related_route, related_id)
      values (
        admin_row.id,
        case when tg_op = 'UPDATE' then 'Report resubmitted' else 'New daily report submitted' end,
        coalesce(member_name, 'A team member') || ' submitted report ' || new.report_code || ' (' || new.report_date || ').',
        'submission',
        'report-review',
        new.id::text
      );
    end loop;
  end if;

  if tg_op = 'UPDATE' and new.status in ('under_review', 'approved', 'changes_requested')
     and (new.status <> old.status or new.feedback is distinct from old.feedback) then
    insert into public.notifications (user_id, title, message, category, related_route, related_id)
    values (
      new.member_id,
      'Report ' || replace(initcap(replace(new.status, '_', ' ')), ' ', ' '),
      coalesce(nullif(new.feedback, ''), 'Your report ' || new.report_code || ' was updated to ' || new.status || '.'),
      'feedback',
      'report-details',
      new.id::text
    );
  end if;

  return new;
end;
$$;

drop trigger if exists notify_report_events on public.daily_reports;
create trigger notify_report_events after insert or update on public.daily_reports
for each row execute function public.notify_report_events();

-- Notify targeted active users when an admin creates an announcement
create or replace function public.notify_announcement_created()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  recipient record;
begin
  for recipient in
    select id from public.profiles
    where status = 'active'
      and (
        new.target_audience = 'all'
        or (new.target_audience = 'members' and role = 'member')
        or (new.target_audience = 'admins' and role = 'admin')
      )
  loop
    insert into public.notifications (user_id, title, message, category, related_route, related_id)
    values (
      recipient.id,
      'Announcement: ' || new.title,
      left(new.message, 320),
      'announcement',
      'notifications',
      new.id::text
    );
  end loop;
  return new;
end;
$$;

drop trigger if exists notify_announcement_created on public.announcements;
create trigger notify_announcement_created after insert on public.announcements
for each row execute function public.notify_announcement_created();

-- Automatic append-only audit log for every admin action across core tables
create or replace function public.write_admin_audit()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_actor_id uuid;
  v_actor_name text;
  v_action text;
  v_entity_type text;
  v_entity_id text;
  v_details text;
begin
  v_actor_id := auth.uid();
  if v_actor_id is null or not public.is_admin() then
    return coalesce(new, old);
  end if;

  select full_name into v_actor_name from public.profiles where id = v_actor_id;
  v_actor_name := coalesce(nullif(v_actor_name, ''), 'Admin');

  if tg_table_name = 'workspace_settings' then
    v_entity_type := 'settings';
    v_entity_id := '1';
    v_action := 'Updated workspace settings';
    v_details := 'Org: ' || coalesce(new.organization_name, '') || ' · TZ: ' || coalesce(new.timezone, '') || ' · Limits: ' || coalesce(new.max_image_mb::text, '') || 'MB/' || coalesce(new.max_video_mb::text, '') || 'MB';
  elsif tg_table_name = 'daily_targets' then
    v_entity_type := 'target';
    v_entity_id := coalesce(new.id::text, old.id::text);
    if tg_op = 'DELETE' then
      v_action := 'Deleted daily target';
      v_details := old.activity_type || ' (was ' || old.target_count::text || ')';
    else
      v_action := case when tg_op = 'INSERT' then 'Created daily target' else 'Updated daily target' end;
      v_details := new.activity_type || ' = ' || new.target_count::text || ' (effective ' || new.effective_date::text || ')';
    end if;
  elsif tg_table_name = 'scoring_weights' then
    v_entity_type := 'weight';
    v_entity_id := coalesce(new.activity_type, old.activity_type);
    if tg_op = 'DELETE' then
      v_action := 'Deleted scoring weight';
      v_details := old.activity_type;
    else
      v_action := case when tg_op = 'INSERT' then 'Created scoring weight' else 'Updated scoring weight' end;
      v_details := new.activity_type || ' = ' || new.weight::text;
    end if;
  elsif tg_table_name = 'announcements' then
    v_entity_type := 'announcement';
    v_entity_id := coalesce(new.id::text, old.id::text);
    if tg_op = 'DELETE' then
      v_action := 'Deleted announcement';
      v_details := old.title;
    else
      v_action := case when tg_op = 'INSERT' then 'Published announcement' else 'Updated announcement' end;
      v_details := new.title || ' [' || new.priority || ' → ' || new.target_audience || ']';
    end if;
  elsif tg_table_name = 'portfolio_items' then
    v_entity_type := 'portfolio';
    v_entity_id := coalesce(new.id::text, old.id::text);
    if tg_op = 'DELETE' then
      v_action := 'Deleted portfolio item';
      v_details := old.project_name;
    else
      v_action := case when tg_op = 'INSERT' then 'Created portfolio item' else 'Updated portfolio item' end;
      v_details := new.project_name || ' [' || new.status || ']';
    end if;
  elsif tg_table_name = 'connected_facebook_pages' then
    v_entity_type := 'facebook';
    v_entity_id := coalesce(new.id::text, old.id::text);
    if tg_op = 'DELETE' then
      v_action := 'Removed Facebook page';
      v_details := old.page_name;
    else
      v_action := case when tg_op = 'INSERT' then 'Added Facebook page' else 'Updated Facebook page' end;
      v_details := new.page_name || ' (' || new.page_id || ')';
    end if;
  elsif tg_table_name = 'profiles' and tg_op = 'UPDATE' then
    if new.role is not distinct from old.role
       and new.status is not distinct from old.status
       and new.full_name is not distinct from old.full_name
       and new.title is not distinct from old.title
       and new.phone is not distinct from old.phone then
      return new;
    end if;
    v_entity_type := 'member';
    v_entity_id := new.id::text;
    v_action := case
      when new.status <> old.status then 'Changed member status to ' || new.status
      when new.role <> old.role then 'Changed member role to ' || new.role
      else 'Updated member profile'
    end;
    v_details := new.full_name || ' (' || new.email || ') · role=' || new.role || ' · status=' || new.status;
  elsif tg_table_name = 'daily_reports' and tg_op = 'UPDATE' then
    if new.status not in ('under_review', 'approved', 'changes_requested')
       or (new.status is not distinct from old.status and new.feedback is not distinct from old.feedback) then
      return new;
    end if;
    v_entity_type := 'report';
    v_entity_id := new.id::text;
    v_action := 'Reviewed report → ' || new.status;
    v_details := new.report_code || coalesce(' · ' || nullif(left(new.feedback, 140), ''), '');
  else
    return coalesce(new, old);
  end if;

  insert into public.audit_logs (actor_id, actor_name, action, entity_type, entity_id, details)
  values (v_actor_id, v_actor_name, v_action, v_entity_type, v_entity_id, v_details);

  return coalesce(new, old);
end;
$$;

drop trigger if exists aud_ws_trigger on public.workspace_settings;
create trigger aud_ws_trigger after update on public.workspace_settings
for each row execute function public.write_admin_audit();

drop trigger if exists aud_targets_trigger on public.daily_targets;
create trigger aud_targets_trigger after insert or update or delete on public.daily_targets
for each row execute function public.write_admin_audit();

drop trigger if exists aud_weights_trigger on public.scoring_weights;
create trigger aud_weights_trigger after insert or update or delete on public.scoring_weights
for each row execute function public.write_admin_audit();

drop trigger if exists aud_announcements_trigger on public.announcements;
create trigger aud_announcements_trigger after insert or update or delete on public.announcements
for each row execute function public.write_admin_audit();

drop trigger if exists aud_portfolio_trigger on public.portfolio_items;
create trigger aud_portfolio_trigger after insert or update or delete on public.portfolio_items
for each row execute function public.write_admin_audit();

drop trigger if exists aud_fb_pages_trigger on public.connected_facebook_pages;
create trigger aud_fb_pages_trigger after insert or update or delete on public.connected_facebook_pages
for each row execute function public.write_admin_audit();

drop trigger if exists aud_profiles_trigger on public.profiles;
create trigger aud_profiles_trigger after update on public.profiles
for each row execute function public.write_admin_audit();

drop trigger if exists aud_reports_review_trigger on public.daily_reports;
create trigger aud_reports_review_trigger after update on public.daily_reports
for each row execute function public.write_admin_audit();

-- -----------------------------------------------------------------------------
-- 7. ENABLE ROW LEVEL SECURITY ON EVERY TABLE
-- -----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.daily_reports enable row level security;
alter table public.report_revisions enable row level security;
alter table public.report_attachments enable row level security;
alter table public.report_reviews enable row level security;
alter table public.portfolio_items enable row level security;
alter table public.daily_targets enable row level security;
alter table public.scoring_weights enable row level security;
alter table public.notifications enable row level security;
alter table public.announcements enable row level security;
alter table public.facebook_connections enable row level security;
alter table public.connected_facebook_pages enable row level security;
alter table public.audit_logs enable row level security;
alter table public.workspace_settings enable row level security;

-- profiles
drop policy if exists p_read on public.profiles;
create policy p_read on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists p_update_self on public.profiles;
create policy p_update_self on public.profiles for update to authenticated
  using (id = auth.uid() and public.is_active())
  with check (id = auth.uid());

drop policy if exists p_update_admin on public.profiles;
create policy p_update_admin on public.profiles for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- daily_reports (Part A)
drop policy if exists r_read on public.daily_reports;
create policy r_read on public.daily_reports for select to authenticated
  using (member_id = auth.uid() or public.is_admin());

drop policy if exists r_insert on public.daily_reports;
create policy r_insert on public.daily_reports for insert to authenticated
  with check (member_id = auth.uid() and public.is_active() and status in ('draft', 'submitted'));

drop policy if exists r_member_update on public.daily_reports;
create policy r_member_update on public.daily_reports for update to authenticated
  using (member_id = auth.uid() and public.is_active() and status in ('draft', 'submitted', 'changes_requested'))
  with check (member_id = auth.uid() and status in ('draft', 'submitted'));

drop policy if exists r_admin_update on public.daily_reports;
create policy r_admin_update on public.daily_reports for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- report_revisions (Part A)
drop policy if exists v_read on public.report_revisions;
create policy v_read on public.report_revisions for select to authenticated
  using (
    public.is_admin()
    or exists (select 1 from public.daily_reports d where d.id = report_id and d.member_id = auth.uid())
  );

-- report_attachments (owner & admin)
drop policy if exists att_read on public.report_attachments;
create policy att_read on public.report_attachments for select to authenticated
  using (
    public.is_admin()
    or exists (select 1 from public.daily_reports d where d.id = report_id and d.member_id = auth.uid())
  );

drop policy if exists att_write on public.report_attachments;
create policy att_write on public.report_attachments for insert to authenticated
  with check (
    public.is_active()
    and (
      public.is_admin()
      or exists (
        select 1 from public.daily_reports d
        where d.id = report_id and d.member_id = auth.uid()
          and d.status in ('draft', 'submitted', 'changes_requested')
      )
    )
  );

drop policy if exists att_delete on public.report_attachments;
create policy att_delete on public.report_attachments for delete to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.daily_reports d
      where d.id = report_id and d.member_id = auth.uid()
        and d.status in ('draft', 'submitted', 'changes_requested')
    )
  );

-- report_reviews (admin writes; owner & admin read)
drop policy if exists rev_read on public.report_reviews;
create policy rev_read on public.report_reviews for select to authenticated
  using (
    public.is_admin()
    or exists (select 1 from public.daily_reports d where d.id = report_id and d.member_id = auth.uid())
  );

drop policy if exists rev_insert_admin on public.report_reviews;
create policy rev_insert_admin on public.report_reviews for insert to authenticated
  with check (public.is_admin() and admin_id = auth.uid());

-- portfolio_items (owner writes own; admin reads & manages all)
drop policy if exists port_read on public.portfolio_items;
create policy port_read on public.portfolio_items for select to authenticated
  using (member_id = auth.uid() or public.is_admin());

drop policy if exists port_insert on public.portfolio_items;
create policy port_insert on public.portfolio_items for insert to authenticated
  with check (public.is_active() and (member_id = auth.uid() or public.is_admin()));

drop policy if exists port_update on public.portfolio_items;
create policy port_update on public.portfolio_items for update to authenticated
  using ((member_id = auth.uid() and public.is_active()) or public.is_admin())
  with check (member_id = auth.uid() or public.is_admin());

drop policy if exists port_delete on public.portfolio_items;
create policy port_delete on public.portfolio_items for delete to authenticated
  using ((member_id = auth.uid() and public.is_active()) or public.is_admin());

-- daily_targets (admin writes; owner & admin read)
drop policy if exists tgt_read on public.daily_targets;
create policy tgt_read on public.daily_targets for select to authenticated
  using (member_id = auth.uid() or public.is_admin());

drop policy if exists tgt_write_admin on public.daily_targets;
create policy tgt_write_admin on public.daily_targets for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- scoring_weights (all active users read for score calculation; admin writes)
drop policy if exists wt_read on public.scoring_weights;
create policy wt_read on public.scoring_weights for select to authenticated
  using (public.is_active());

drop policy if exists wt_write_admin on public.scoring_weights;
create policy wt_write_admin on public.scoring_weights for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- notifications (own only)
drop policy if exists notif_read_own on public.notifications;
create policy notif_read_own on public.notifications for select to authenticated
  using (user_id = auth.uid());

drop policy if exists notif_update_own on public.notifications;
create policy notif_update_own on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists notif_insert_admin on public.notifications;
create policy notif_insert_admin on public.notifications for insert to authenticated
  with check (public.is_admin());

-- announcements (admins full CRUD; active members read targeted announcements)
drop policy if exists ann_read on public.announcements;
create policy ann_read on public.announcements for select to authenticated
  using (
    public.is_admin()
    or (public.is_active() and target_audience in ('all', 'members'))
  );

drop policy if exists ann_insert_admin on public.announcements;
create policy ann_insert_admin on public.announcements for insert to authenticated
  with check (public.is_admin());

drop policy if exists ann_update_admin on public.announcements;
create policy ann_update_admin on public.announcements for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists ann_delete_admin on public.announcements;
create policy ann_delete_admin on public.announcements for delete to authenticated
  using (public.is_admin());

-- facebook_connections (admin & server only)
drop policy if exists fbc_admin on public.facebook_connections;
create policy fbc_admin on public.facebook_connections for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- connected_facebook_pages (admin all; assigned member reads own)
drop policy if exists fbp_read on public.connected_facebook_pages;
create policy fbp_read on public.connected_facebook_pages for select to authenticated
  using (public.is_admin() or assigned_member_id = auth.uid());

drop policy if exists fbp_admin on public.connected_facebook_pages;
create policy fbp_admin on public.connected_facebook_pages for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- audit_logs (strictly append-only: admin reads & inserts; NO update/delete policies)
drop policy if exists aud_read_admin on public.audit_logs;
create policy aud_read_admin on public.audit_logs for select to authenticated
  using (public.is_admin());

drop policy if exists aud_insert_admin on public.audit_logs;
create policy aud_insert_admin on public.audit_logs for insert to authenticated
  with check (public.is_admin() and actor_id = auth.uid());

-- workspace_settings (active users read; admin updates)
drop policy if exists ws_read on public.workspace_settings;
create policy ws_read on public.workspace_settings for select to authenticated
  using (public.is_active());

drop policy if exists ws_write_admin on public.workspace_settings;
create policy ws_write_admin on public.workspace_settings for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- 8. PRIVATE STORAGE BUCKETS (PNGs, Proofs, Avatars)
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('reports', 'reports', false, 5242880, array['image/png'])
on conflict (id) do update set public = false, file_size_limit = 5242880, allowed_mime_types = array['image/png'];

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'proofs', 'proofs', false, 52428800,
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'video/mp4', 'video/webm', 'video/quicktime']
)
on conflict (id) do update set public = false, file_size_limit = 52428800;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = 2097152;

-- reports bucket policies (Part A)
drop policy if exists png_read on storage.objects;
create policy png_read on storage.objects for select to authenticated
  using (bucket_id = 'reports' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

drop policy if exists png_add on storage.objects;
create policy png_add on storage.objects for insert to authenticated
  with check (bucket_id = 'reports' and (((storage.foldername(name))[1] = auth.uid()::text and public.is_active()) or public.is_admin()));

drop policy if exists png_update on storage.objects;
create policy png_update on storage.objects for update to authenticated
  using (bucket_id = 'reports' and (((storage.foldername(name))[1] = auth.uid()::text and public.is_active()) or public.is_admin()));

-- proofs bucket policies (private per-member folder)
drop policy if exists proofs_read on storage.objects;
create policy proofs_read on storage.objects for select to authenticated
  using (bucket_id = 'proofs' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

drop policy if exists proofs_add on storage.objects;
create policy proofs_add on storage.objects for insert to authenticated
  with check (bucket_id = 'proofs' and (((storage.foldername(name))[1] = auth.uid()::text and public.is_active()) or public.is_admin()));

drop policy if exists proofs_delete on storage.objects;
create policy proofs_delete on storage.objects for delete to authenticated
  using (bucket_id = 'proofs' and (((storage.foldername(name))[1] = auth.uid()::text and public.is_active()) or public.is_admin()));

-- avatars bucket policies (owner & admin)
drop policy if exists avatars_read on storage.objects;
create policy avatars_read on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

drop policy if exists avatars_write on storage.objects;
create policy avatars_write on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (((storage.foldername(name))[1] = auth.uid()::text and public.is_active()) or public.is_admin()));

drop policy if exists avatars_update on storage.objects;
create policy avatars_update on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (((storage.foldername(name))[1] = auth.uid()::text and public.is_active()) or public.is_admin()));

-- brand bucket (public read for login/header logo; strictly admin-only write)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('brand', 'brand', true, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 2097152, allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp'];

drop policy if exists brand_read on storage.objects;
create policy brand_read on storage.objects for select to public
  using (bucket_id = 'brand');

drop policy if exists brand_write_admin on storage.objects;
create policy brand_write_admin on storage.objects for insert to authenticated
  with check (bucket_id = 'brand' and public.is_admin());

drop policy if exists brand_update_admin on storage.objects;
create policy brand_update_admin on storage.objects for update to authenticated
  using (bucket_id = 'brand' and public.is_admin());

drop policy if exists brand_delete_admin on storage.objects;
create policy brand_delete_admin on storage.objects for delete to authenticated
  using (bucket_id = 'brand' and public.is_admin());
