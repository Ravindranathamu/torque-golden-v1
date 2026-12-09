-- Full-payload app sync can contain a stale appointment snapshot. Preserve the
-- server-side reservation-message claim so another session cannot clear it.
create or replace function public.preserve_reservation_message_claim()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.collection = 'appointments'
    and coalesce(old.payload->>'reservationMessageSentAt', '') <> ''
    and coalesce(new.payload->>'reservationMessageSentAt', '') = ''
  then
    new.payload := jsonb_set(
      new.payload,
      '{reservationMessageSentAt}',
      old.payload->'reservationMessageSentAt',
      true
    );
  end if;
  return new;
end;
$$;

drop trigger if exists app_records_preserve_reservation_message_claim on public.app_records;
create trigger app_records_preserve_reservation_message_claim
  before update on public.app_records
  for each row execute function public.preserve_reservation_message_claim();
