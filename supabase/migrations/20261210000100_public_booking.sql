-- Public reservation booking for cloud workshops.
-- Anonymous customers can validate a private booking token and submit a pending
-- reservation without access to workshop records. Staff-only data is never returned.

create or replace function public.public_booking_workshop(p_token text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'slug', w.slug,
    'company_name', w.company_name,
    'address', w.address,
    'phone', w.phone,
    'logo', w.logo_url,
    'brand_color', w.brand_color,
    'accent_color', w.accent_color,
    'booking_token', p_token
  )
  from public.app_records ar
  join public.workshops w on w.id = ar.workshop_id
  where ar.collection = 'settings'
    and ar.record_id = 'workshop'
    and ar.deleted = false
    and w.configured
    and ar.payload->>'bookingToken' = trim(coalesce(p_token, ''))
  limit 1;
$$;

create or replace function public.public_submit_booking(p_token text, p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_workshop uuid;
  v_name text := trim(coalesce(p_payload->>'customer_name', p_payload->>'customerName', ''));
  v_phone text := regexp_replace(coalesce(p_payload->>'phone', ''), '\D', '', 'g');
  v_vehicle text := upper(regexp_replace(trim(coalesce(p_payload->>'vehicle_no', p_payload->>'vehicleNo', '')), '\s+', ' ', 'g'));
  v_model text := trim(coalesce(p_payload->>'vehicle_model', p_payload->>'vehicleModel', ''));
  v_repair text := trim(coalesce(p_payload->>'repair_type', p_payload->>'repairType', ''));
  v_scheduled timestamptz;
  v_notes text := nullif(trim(coalesce(p_payload->>'notes', '')), '');
  v_id text := 'apt_' || replace(gen_random_uuid()::text, '-', '');
  v_notification_id text := 'ntf_' || replace(gen_random_uuid()::text, '-', '');
  v_reference text;
  v_timestamp timestamptz := now();
  v_sort integer;
  v_appointment jsonb;
  v_notification jsonb;
begin
  if trim(coalesce(p_token, '')) = '' then
    return jsonb_build_object('ok', false, 'message', 'This booking link has expired or does not belong to the workshop.');
  end if;

  select ar.workshop_id into v_workshop
  from public.app_records ar
  join public.workshops w on w.id = ar.workshop_id
  where ar.collection = 'settings'
    and ar.record_id = 'workshop'
    and ar.deleted = false
    and w.configured
    and ar.payload->>'bookingToken' = trim(p_token)
  limit 1;

  if v_workshop is null then
    return jsonb_build_object('ok', false, 'message', 'This booking link has expired or does not belong to the workshop.');
  end if;

  if v_name = '' then
    return jsonb_build_object('ok', false, 'message', 'Enter your name.');
  end if;
  if v_phone !~ '^947\d{8}$' then
    return jsonb_build_object('ok', false, 'message', 'Enter a valid Sri Lankan mobile number.');
  end if;
  if v_vehicle = '' then
    return jsonb_build_object('ok', false, 'message', 'Enter the vehicle number.');
  end if;
  if v_model = '' then
    return jsonb_build_object('ok', false, 'message', 'Enter the vehicle make and model.');
  end if;
  if v_repair = '' then
    return jsonb_build_object('ok', false, 'message', 'Choose a repair type.');
  end if;

  begin
    v_scheduled := (p_payload->>'scheduled_at')::timestamptz;
  exception when others then
    begin
      v_scheduled := (p_payload->>'scheduledAt')::timestamptz;
    exception when others then
      return jsonb_build_object('ok', false, 'message', 'Choose a valid appointment date and time.');
    end;
  end;

  if v_scheduled is null then
    return jsonb_build_object('ok', false, 'message', 'Choose the appointment date and time.');
  end if;
  if v_scheduled < v_timestamp - interval '1 hour' then
    return jsonb_build_object('ok', false, 'message', 'Choose a date and time in the future.');
  end if;

  select coalesce(max(sort_order), 0) + 1 into v_sort
  from public.app_records
  where workshop_id = v_workshop and collection = 'appointments';

  v_reference := 'APT-' || (
    1001 + (
      select count(*)
      from public.app_records
      where workshop_id = v_workshop
        and collection = 'appointments'
        and deleted = false
    )
  )::text;

  v_appointment := jsonb_build_object(
    'id', v_id,
    'reference', v_reference,
    'createdAt', v_timestamp,
    'updatedAt', v_timestamp,
    'token', trim(p_token),
    'customerName', v_name,
    'phone', '+' || v_phone,
    'vehicleNo', v_vehicle,
    'vehicleModel', v_model,
    'repairType', v_repair,
    'scheduledAt', v_scheduled,
    'notes', v_notes,
    'status', 'Pending',
    'source', 'Booking link'
  );

  insert into public.app_records (
    workshop_id, collection, record_id, payload, sort_order, deleted
  ) values (
    v_workshop, 'appointments', v_id, v_appointment, v_sort, false
  );

  v_notification := jsonb_build_object(
    'id', v_notification_id,
    'departments', jsonb_build_array('Supervisor', 'Owner'),
    'title', 'New reservation request',
    'message', v_vehicle || ' · ' || v_model || ' · ' || v_repair || ' · ' || v_scheduled::text,
    'priority', 'high',
    'createdAt', v_timestamp,
    'read', false,
    'link', '/appointments',
    'vehicleNo', v_vehicle,
    'eventType', 'appointment'
  );

  insert into public.app_records (
    workshop_id, collection, record_id, payload, sort_order, deleted
  ) values (
    v_workshop, 'notifications', v_notification_id, v_notification, 0, false
  );

  return jsonb_build_object(
    'ok', true,
    'id', v_id,
    'reference', v_reference
  );
end;
$$;

revoke all on function public.public_booking_workshop(text) from public;
revoke all on function public.public_submit_booking(text, jsonb) from public;
grant execute on function public.public_booking_workshop(text) to anon, authenticated;
grant execute on function public.public_submit_booking(text, jsonb) to anon, authenticated;
