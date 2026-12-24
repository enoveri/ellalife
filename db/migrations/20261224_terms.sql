-- Which version of the terms a member agreed to when creating their account, and when.
-- Agreeing also starts Ella's welcome emails (see app/onboarding/actions.ts).
-- Members who joined before this have no value and are not added to any emails.
-- Additive only.
alter table ella.profiles add column if not exists terms_version text;
alter table ella.profiles add column if not exists terms_accepted_at timestamptz;
