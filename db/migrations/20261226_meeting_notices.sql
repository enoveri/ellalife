-- Remembers which appointment a notice is about, so its email can show the right meeting.
alter table ella.community_notifications
  add column if not exists appointment_id uuid references ella.consultation_appointments(id) on delete set null;
