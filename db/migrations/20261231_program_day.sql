-- Which day of a programme someone is on. The day they join is Day 1, and the next day starts at midnight in Kampala.
-- People who joined before 31 December 2026 keep the older count, where Day 1 was the day after joining, so nobody misses a lesson or reminder.
create or replace function ella.program_day(joined timestamptz) returns integer language sql stable set search_path to 'pg_catalog' as $$
  select (now() at time zone 'Africa/Kampala')::date - (joined at time zone 'Africa/Kampala')::date
    + case when joined < timestamptz '2026-12-31 00:00:00+03' then 0 else 1 end
$$;
grant execute on function ella.program_day(timestamptz) to ella_app;
