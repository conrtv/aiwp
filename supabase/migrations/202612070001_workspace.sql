create schema planner;
revoke all on schema planner from public;
create table planner.weddings (
 id uuid primary key default gen_random_uuid(), name text not null, revision integer not null default 0,
 profile jsonb not null default '{}', updated_by uuid not null, updated_at timestamptz not null default now()
);
create table planner.members (
 wedding_id uuid not null references planner.weddings, user_id uuid not null, email text not null,
 primary key(wedding_id,user_id)
);
create index members_user on planner.members(user_id);
create table planner.invitations (
 digest text primary key, wedding_id uuid not null references planner.weddings, email text not null,
 expires_at timestamptz not null, redeemed_at timestamptz, created_by uuid not null
);
create table planner.jobs (
 id uuid primary key default gen_random_uuid(), wedding_id uuid not null references planner.weddings,
 state text not null check(state in ('queued','running','needs_input','ready_for_review','completed','failed','canceled')),
 requested_by uuid not null, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 revision integer not null, snapshot jsonb not null, workflow text not null, model text, attempts int not null default 0,
 lease_id uuid, lease_until timestamptz, proposal jsonb, question text, failure text,
 approved_by uuid, approved_at timestamptz, selected_keys text[], latency_ms int
);
create unique index one_open_job on planner.jobs(wedding_id)
 where state in ('queued','running','ready_for_review','needs_input');
create index jobs_queue on planner.jobs(state,created_at);
create table planner.tasks (
 wedding_id uuid not null references planner.weddings, key text not null, title text not null, priority text not null,
 weeks_before int not null, due_date date, dependencies text[] not null, reason text not null,
 completed boolean not null default false, manual boolean not null default false, job_id uuid not null references planner.jobs,
 updated_by uuid not null, updated_at timestamptz not null default now(), primary key(wedding_id,key)
);
create table planner.activity (
 id bigint generated always as identity primary key, wedding_id uuid not null references planner.weddings,
 actor uuid, kind text not null, detail text not null, changes jsonb, created_at timestamptz not null default now()
);
create index activity_wedding on planner.activity(wedding_id,id desc);
