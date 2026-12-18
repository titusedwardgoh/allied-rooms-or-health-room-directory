-- Paste this in the Supabase SQL Editor and run it.
-- Follow-up email tracking on clinician listing inquiries.

alter table public.inquiries
  add column if not exists email_sent boolean not null default false;

alter table public.inquiries
  add column if not exists responded boolean not null default false;

create index if not exists inquiries_email_sent_idx
  on public.inquiries (email_sent);

create index if not exists inquiries_responded_idx
  on public.inquiries (responded);
