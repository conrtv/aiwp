create table planner.job_requests (
 wedding_id uuid not null references planner.weddings,
 request_id uuid not null, job_id uuid not null references planner.jobs,
 primary key(wedding_id,request_id)
);
