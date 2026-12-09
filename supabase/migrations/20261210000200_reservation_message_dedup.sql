-- Claim one reservation message per appointment across all workshop sessions.
-- Atomic UPDATE prevents duplicate WAHA sends from realtime replay, reconnects,
-- multiple owner devices or multiple logged-in workshop sessions.

create or replace function public.claim_reservation_message(p_appointment_id text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_found boolean;
  v_timestamp timestamptz := now();
begin
  if trim(coalesce(p_appointment_id, '')) = '' then
    return false;
  end if;

  update public.app_records ar
  set payload = jsonb_set(
    ar.payload,
    '{reservationMessageSentAt}',
    to_jsonb(v_timestamp::text),
    true
  )
  where ar.collection = 'appointments'
    and ar.record_id = trim(p_appointment_id)
    and ar.deleted = false
    and ar.payload->>'source' = 'Booking link'
    and ar.payload->>'status' = 'Pending'
    and coalesce(ar.payload->>'reservationMessageSentAt', '') = ''
    and ar.workshop_id = public.current_workshop_id()
  returning true into v_found;

  return coalesce(v_found, false);
end;
$$;

revoke all on function public.claim_reservation_message(text) from public;
grant execute on function public.claim_reservation_message(text) to authenticated;
