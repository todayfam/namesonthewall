-- Add a `referrer` column so we can see where visitors are coming from
-- (Google / Reddit / direct / etc). Stored as a normalized source label
-- (see lib/events/referrer.ts), not as a full URL.

alter table events add column referrer text;

create index events_referrer on events (referrer) where referrer is not null;
