-- Fictional, deliberately unclaimed workspace for inspecting the schema.
insert into planner.weddings(id,name,profile,updated_by) values
('00000000-0000-4000-8000-000000000001','Rowan & Jules',
 '{"season":"Autumn","location":"Madison","priorities":"Candid photos","completed":["venue"]}',
 '00000000-0000-4000-8000-000000000002') on conflict do nothing;
