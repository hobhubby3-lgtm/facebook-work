# Backend Schema

## Part A: written in code (not yet tested on a live project)
```sql
-- INSPIRE FACEBOOK: run once in Supabase > SQL Editor (new project)
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  member_no int generated always as identity,
  full_name text not null,
  email text not null,
  role text not null default 'member' check (role in ('admin','member')),
  status text not null default 'active' check (status in ('active','inactive')),
  created_at timestamptz not null default now()
);

create function valid_counts(c jsonb) returns boolean language sql immutable as $$
  select jsonb_typeof(c) = 'object' and not exists (
    select 1 from jsonb_each(c) where value::text !~ '^[0-9]{1,6}$') $$;

create table daily_reports (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references profiles,
  report_date date not null,
  status text not null default 'draft' check (status in
    ('draft','submitted','under_review','approved','changes_requested')),
  counts jsonb not null default '{}' check (valid_counts(counts)),
  working_hours numeric(4,2) not null default 0 check (working_hours between 0 and 24),
  work_description text, challenges text, next_day_plan text, notes text,
  feedback text,
  png_path text,
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (member_id, report_date)
);
create index on daily_reports (report_date);

create table report_revisions (
  id bigint generated always as identity primary key,
  report_id uuid not null references daily_reports on delete cascade,
  actor_id uuid,
  old_data jsonb not null,
  created_at timestamptz not null default now()
);

create function is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin' and status = 'active') $$;
create function is_active() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and status = 'active') $$;

create function new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email, full_name) values (new.id, new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email,'@',1)));
  return new;
end $$;
create trigger on_new_user after insert on auth.users for each row execute function new_user();

create function guard_report() returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if tg_op = 'UPDATE' then
    new.member_id := old.member_id;
    new.report_date := old.report_date;
    new.submitted_at := old.submitted_at;
    if not is_admin() then new.feedback := old.feedback; end if;
    if (to_jsonb(old) - 'png_path' - 'updated_at') <> (to_jsonb(new) - 'png_path' - 'updated_at') then
      insert into report_revisions (report_id, actor_id, old_data) values (old.id, auth.uid(), to_jsonb(old));
    end if;
    if new.status = 'submitted' and old.status <> 'submitted' then new.submitted_at := now(); end if;
  else
    new.feedback := null;
    new.submitted_at := case when new.status = 'submitted' then now() end;
    if new.report_date > (now() at time zone 'Asia/Karachi')::date then
      raise exception 'Report date cannot be in the future';
    end if;
  end if;
  return new;
end $$;
create trigger guard_report before insert or update on daily_reports for each row execute function guard_report();

alter table profiles enable row level security;
alter table daily_reports enable row level security;
alter table report_revisions enable row level security;

create policy p_read on profiles for select to authenticated using (id = auth.uid() or is_admin());
create policy r_read on daily_reports for select to authenticated using (member_id = auth.uid() or is_admin());
create policy r_insert on daily_reports for insert to authenticated
  with check (member_id = auth.uid() and is_active() and status in ('draft','submitted'));
create policy r_member_update on daily_reports for update to authenticated
  using (member_id = auth.uid() and is_active() and status in ('draft','submitted','changes_requested'))
  with check (member_id = auth.uid() and status in ('draft','submitted'));
create policy r_admin_update on daily_reports for update to authenticated using (is_admin()) with check (is_admin());
create policy v_read on report_revisions for select to authenticated using (
  is_admin() or exists (select 1 from daily_reports d where d.id = report_id and d.member_id = auth.uid()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('reports','reports', false, 5242880, array['image/png']);
create policy png_read on storage.objects for select to authenticated using
  (bucket_id = 'reports' and ((storage.foldername(name))[1] = auth.uid()::text or is_admin()));
create policy png_add on storage.objects for insert to authenticated with check
  (bucket_id = 'reports' and (((storage.foldername(name))[1] = auth.uid()::text and is_active()) or is_admin()));
```

## Part B: planned tables (design only, do not run yet)
All ids are uuid primary keys; every table has created_at. Each needs RLS before use.

| Table | Columns | Access |
|---|---|---|
| report_attachments | report_id → daily_reports, file_path, url, file_type, original_filename, size_bytes | Owner and admin |
| report_reviews | report_id, admin_id → profiles, status, feedback | Admin writes; owner reads |
| portfolio_items | member_id, project_name, description, category, thumbnail_path, video_url, post_url, image_paths, completion_date, skills, status, sort_order | Owner writes; admin reads and manages |
| daily_targets | member_id, activity_type, target_count, effective_date; unique(member_id, activity_type, effective_date) | Admin writes; owner reads |
| scoring_weights | activity_type unique, weight | Admin |
| notifications | user_id, title, message, is_read | Own only |
| facebook_connections | user_id, connection_status, encrypted_token_reference, connected_at | Server and admin |
| connected_facebook_pages | connection_id, page_id unique, page_name, assigned_member_id | Admin; assigned member reads |
| audit_logs | actor_id, action, entity_type, entity_id | Admin reads; server writes |

Also planned: profiles.profile_photo and daily_reports.target_completion.
