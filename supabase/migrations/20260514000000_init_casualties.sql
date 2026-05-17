-- Schema for the NARA DCAS Vietnam casualty dataset, sized to the Duke
-- University Libraries reissue (DCAS.VN.EXT, 58,221 rows, 54 columns).
-- Drops and recreates because the previous v1 was a guess made before we'd
-- seen the file. The table holds no data yet, so a clean replace is safe.
--
-- Includes "sensitive" fields (race, ethnic_group, religion, marital_status,
-- casualty_reason, casualty_circumstances). Per CLAUDE.md, these are used
-- ONLY as matching signal in the AI ranker. They must never appear on a
-- user-facing surface.

drop policy if exists "casualties_public_read" on casualties;
drop table if exists casualties;

create extension if not exists pg_trgm;

create table casualties (
  id                       text primary key,            -- sha1(name|dob|doc)[0:16]
  last_name                text not null,               -- parsed from MEMBER NAME
  first_name               text not null,               -- parsed from MEMBER NAME
  middle_name              text,                        -- parsed from MEMBER NAME
  full_name                text not null,               -- original MEMBER NAME string
  branch                   text,                        -- MEMBER SERVICE NAME
  rank                     text,                        -- MEMBER RANK OR RATE
  paygrade                 text,                        -- MEMBER PAYGRADE
  occupation_code          text,                        -- MEMBER OCCUPATION CODE
  occupation               text,                        -- MEMBER OCCUPATION NAME
  unit                     text,                        -- MEMBER UNIT
  gender                   text,                        -- MEMBER'S GENDER
  home_city                text,                        -- HOME OF RECORD CITY
  home_county              text,                        -- HOME OF RECORD COUNTY
  home_state_code          text,                        -- HOME OF RECORD STATE CODE
  home_state_name          text,                        -- STATE OR PROVINCE NAME
  home_country             text,                        -- HOME OF RECORD COUNTRY CODE
  date_of_birth            date,                        -- parsed from YYYYMMDD int
  date_of_casualty         date,                        -- parsed from YYYYMMDD int
  year_of_casualty         smallint,                    -- YEAR OF DEATH
  casualty_country         text,                        -- COUNTRY/OVER WATER NAME
  casualty_city            text,                        -- CASUALTY CITY
  casualty_category        text,                        -- CASUALTY CATEGORY
  hostile                  boolean,                     -- H=true, N=false
  remains_recovered        boolean,                     -- Y=true, N=false
  panel                    text,                        -- e.g. "63W"
  line                     text,                        -- e.g. "014"
  panel_line               text,                        -- original "63W 014"

  -- Sensitive fields (matching signal only — see CLAUDE.md).
  race                     text,                        -- RACE NAME
  ethnic_group             text,                        -- ETHNIC GROUP NAME
  religion                 text,                        -- RELIGION SHORT NAME
  marital_status           text,                        -- MARITAL NAME
  casualty_reason          text,                        -- CASUALTY REASON NAME
  casualty_circumstances   text,                        -- CASUALTY CIRCUMSTANCES

  created_at               timestamptz not null default now()
);

-- pg_trgm GIN indexes power fuzzy-name prefilter in lib/dcas/queries.ts.
create index casualties_full_name_trgm  on casualties using gin (full_name  gin_trgm_ops);
create index casualties_last_name_trgm  on casualties using gin (last_name  gin_trgm_ops);
create index casualties_first_name_trgm on casualties using gin (first_name gin_trgm_ops);

-- B-tree indexes support structured filter routes (/state, /year, /panel).
create index casualties_home_state_code   on casualties (home_state_code);
create index casualties_branch            on casualties (branch);
create index casualties_year_of_casualty  on casualties (year_of_casualty);
create index casualties_date_of_casualty  on casualties (date_of_casualty);
create index casualties_panel_line        on casualties (panel, line);

-- RLS: public read; no anon writes (absence of policy = denied for INSERT/
-- UPDATE/DELETE). The service-role key used by the importer bypasses RLS.
alter table casualties enable row level security;

create policy "casualties_public_read"
  on casualties
  for select
  to anon, authenticated
  using (true);
