-- Aggregate views used by /stats. `security_invoker = true` makes each
-- view honor the calling role's RLS on `casualties` (anon has SELECT, no
-- writes) instead of running as the view owner.

create or replace view casualties_by_year
with (security_invoker = true) as
  select year_of_casualty as year, count(*)::int as deaths
  from casualties
  where year_of_casualty is not null
  group by year_of_casualty
  order by year_of_casualty;

create or replace view casualties_by_branch
with (security_invoker = true) as
  select branch, count(*)::int as deaths
  from casualties
  where branch is not null
  group by branch
  order by deaths desc;

create or replace view casualties_by_state
with (security_invoker = true) as
  select home_state_code as state_code,
         home_state_name as state_name,
         count(*)::int as deaths
  from casualties
  where home_state_code is not null
  group by home_state_code, home_state_name
  order by deaths desc;

grant select on
  casualties_by_year,
  casualties_by_branch,
  casualties_by_state
  to anon, authenticated;
