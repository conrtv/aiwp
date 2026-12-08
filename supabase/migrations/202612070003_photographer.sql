-- The existing plan queue keeps its data and can now run alongside a photographer search.
alter table planner.jobs drop constraint jobs_state_check;
alter table planner.jobs add constraint jobs_state_check check (state in
 ('queued','running','needs_input','ready_for_review','waiting_external','completed','failed','canceled'));
drop index planner.one_open_job;
create unique index one_open_workflow on planner.jobs(wedding_id, workflow)
 where state in ('queued','running','needs_input','ready_for_review','waiting_external');
create table planner.photographers (
 id uuid primary key default gen_random_uuid(), job_id uuid not null references planner.jobs,
 identity_key text not null, name text not null, evidence jsonb not null, fit text not null,
 checked_at timestamptz not null, active boolean not null default true,
 draft text, contacted_at timestamptz, contacted_by uuid, contact_method text,
 unique(job_id,identity_key)
);
create table planner.photo_exclusions (
 wedding_id uuid not null references planner.weddings, name_key text not null, name text not null,
 reason text not null, actor uuid not null, updated_at timestamptz not null default now(),
 primary key(wedding_id,name_key)
);
