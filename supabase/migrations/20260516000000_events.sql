-- Server-side analytics: aggregate event log.
--
-- No cookies, no IP, no user-agent, no PII. We track types of activity to
-- answer questions like "how many people search vs. how many click through
-- to VVMF" — never to identify individuals.
--
-- Service-role key is required for both INSERT (from the app) and SELECT
-- (the /admin dashboard reads via service role too). RLS is enabled with
-- no policies, so anon is blocked from both reading and writing.

create table events (
  id              bigserial primary key,
  type            text not null,        -- 'page_view' | 'search' | 'name_view' | 'vvmf_click'
  path            text,                 -- URL path the event happened on
  query_hash      text,                 -- search: sha1(normalized query)[:16]
  parsed          jsonb,                -- search: { stateCode, branch, year, hadName, hadCity }
  candidate_count int,                  -- search: how many candidates the SQL prefilter returned
  ranked_count    int,                  -- search: how many ranked items came back
  status          text,                 -- search: 'ok' | 'no_matches' | 'ai_failed' | 'over_cap'
  record_id       text,                 -- name_view / vvmf_click: the casualty record id
  source_page     text,                 -- vvmf_click: which page they clicked from
  cached          boolean,              -- search: was the result served from cache?
  created_at      timestamptz not null default now()
);

create index events_type_created_at on events (type, created_at desc);
create index events_created_at      on events (created_at desc);
create index events_status          on events (status) where status is not null;
create index events_record_id       on events (record_id) where record_id is not null;

-- RLS on, with no policies → anon cannot read or write. The service-role
-- key bypasses RLS, which the app uses for both INSERT and the admin
-- SELECT. Do not add an anon policy.
alter table events enable row level security;
