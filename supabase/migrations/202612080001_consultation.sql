-- Returning couples keep their existing home. New weddings start with the planner.
alter table planner.weddings alter column profile set default '{"consultation_step":"stage"}'::jsonb;
