-- เปลี่ยนเวลาเริ่ม/เลิกกะทีม B ได้ (มีผลตั้งแต่วันที่เลือก · วันก่อนหน้าใช้เวลาเดิม ไม่กระทบประวัติ)
-- migration: shift_times

create table if not exists public.shift_times(
  shift_id   text not null references public.shifts(id),
  from_date  date not null,
  start_time time not null,
  end_time   time not null,
  set_by     uuid,
  set_at     timestamptz not null default now(),
  primary key (shift_id, from_date)
);
alter table public.shift_times enable row level security;
drop policy if exists shift_times_read on public.shift_times;
create policy shift_times_read on public.shift_times for select to authenticated using (true);
revoke all on public.shift_times from anon;
grant select on public.shift_times to authenticated;

-- เวลาเริ่ม/เลิกของกะในวันนั้น (ใช้ค่าที่ตั้งล่าสุดที่เริ่มไม่เกินวันนั้น · ไม่มี = ค่าเดิมในตาราง shifts)
create or replace function public.shift_st(p_date date, p_shift text) returns time
language sql stable set search_path to 'public' as $$
  select coalesce((select t.start_time from public.shift_times t where t.shift_id = p_shift and t.from_date <= p_date order by t.from_date desc limit 1),
                  (select s.start_time from public.shifts s where s.id = p_shift));
$$;
create or replace function public.shift_et(p_date date, p_shift text) returns time
language sql stable set search_path to 'public' as $$
  select coalesce((select t.end_time from public.shift_times t where t.shift_id = p_shift and t.from_date <= p_date order by t.from_date desc limit 1),
                  (select s.end_time from public.shifts s where s.id = p_shift));
$$;

create or replace function public.shift_start(p_date date, p_shift text) returns timestamptz
language sql stable set search_path to 'public' as $$
  select ((p_date + public.shift_st(p_date, p_shift)) at time zone 'Asia/Bangkok') from public.shifts s where s.id = p_shift;
$$;
create or replace function public.shift_end(p_date date, p_shift text) returns timestamptz
language sql stable set search_path to 'public' as $$
  select public.shift_start(p_date, p_shift)
       + (case when x.e <= x.s then x.e - x.s + interval '24 hours' else x.e - x.s end)
  from public.shifts s, lateral (select public.shift_st(p_date, p_shift) s, public.shift_et(p_date, p_shift) e) x
  where s.id = p_shift;
$$;

-- ข้อความแจ้งเตือนใช้เวลากะของวันนั้น (แก้เฉพาะข้อความ ส่วนอื่นเหมือนเดิมทุกตัวอักษร)
do $m$
declare src text; n int;
  procedure_rep text[][] := array[
    -- ชื่อฟังก์ชัน, ข้อความเดิม, ข้อความใหม่, จำนวนครั้งที่ต้องเจอ
    array['check_in',   'to_char(sh.start_time,''HH24.MI'')',   'to_char(shift_st(p_date,sh.id),''HH24.MI'')', '2'],
    array['check_out',  'select start_time into sst from shifts where id = rec.shift_id;', 'sst := shift_st(rec.work_date, rec.shift_id);', '1'],
    array['demo_tick',  'to_char(sh.start_time,''HH24.MI'')',   'to_char(shift_st(d,sh.id),''HH24.MI'')', '3'],
    array['remind_tick','to_char(sh.start_time, ''HH24.MI'')',  'to_char(shift_st(d, sh.id), ''HH24.MI'')', '2'],
    array['remind_tick','to_char(sh.end_time, ''HH24.MI'')',    'to_char(shift_et(d, sh.id), ''HH24.MI'')', '1'],
    array['summary_data','to_char(sh.start_time,''HH24.MI'')',  'to_char(shift_st(p_date,sh.id),''HH24.MI'')', '1'],
    array['summary_data','to_char(sh.end_time,''HH24.MI'')',    'to_char(shift_et(p_date,sh.id),''HH24.MI'')', '1'],
    array['set_override_days','to_char(sh.start_time,''HH24.MI'')','to_char(shift_st(p_dates[1],sh.id),''HH24.MI'')', '2']
  ];
  fn text; done text[] := '{}'; i int;
begin
  foreach fn in array array['check_in','check_out','demo_tick','remind_tick','summary_data','set_override_days'] loop
    select pg_get_functiondef(p.oid) into src from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = fn;
    if src is null then raise exception 'ไม่พบฟังก์ชัน %', fn; end if;
    for i in 1..array_length(procedure_rep, 1) loop
      if procedure_rep[i][1] <> fn then continue; end if;
      n := (length(src) - length(replace(src, procedure_rep[i][2], ''))) / length(procedure_rep[i][2]);
      if n <> procedure_rep[i][4]::int then raise exception '% : เจอ "%" % ครั้ง (ต้อง %)', fn, procedure_rep[i][2], n, procedure_rep[i][4]; end if;
      src := replace(src, procedure_rep[i][2], procedure_rep[i][3]);
    end loop;
    execute src;
  end loop;
end
$m$;

-- ผู้ดูแลตั้งเวลากะทีม B (B1 = กลางวัน, B2 = กลางคืน) เริ่มตั้งแต่วันที่เลือก (พรุ่งนี้เป็นต้นไป ไม่เกิน 1 ปี)
create or replace function public.admin_set_shift_b(p_from date, p_day_s time, p_day_e time, p_night_s time, p_night_e time)
returns void language plpgsql security definer set search_path to 'public' as $$
declare today date := (now() at time zone 'Asia/Bangkok')::date; dm int; nm int; ids uuid[];
begin
  if not is_admin() then raise exception 'เฉพาะผู้ดูแลระบบ'; end if;
  if p_from is null or p_day_s is null or p_day_e is null or p_night_s is null or p_night_e is null then raise exception 'กรอกเวลาให้ครบ'; end if;
  if p_from <= today then raise exception 'เลือกวันเริ่มตั้งแต่พรุ่งนี้เป็นต้นไป'; end if;
  if p_from > today + 366 then raise exception 'เลือกวันเริ่มได้ไม่เกิน 1 ปี'; end if;
  dm := (extract(epoch from (p_day_e - p_day_s))::int / 60 + 1440) % 1440;
  nm := (extract(epoch from (p_night_e - p_night_s))::int / 60 + 1440) % 1440;
  if dm < 60 or dm > 960 or nm < 60 or nm > 960 then raise exception 'กะหนึ่งต้องยาว 1–16 ชั่วโมง'; end if;
  insert into shift_times(shift_id, from_date, start_time, end_time, set_by) values
    ('B1', p_from, p_day_s, p_day_e, auth.uid()), ('B2', p_from, p_night_s, p_night_e, auth.uid())
  on conflict (shift_id, from_date) do update set start_time = excluded.start_time, end_time = excluded.end_time, set_by = excluded.set_by, set_at = now();
  select coalesce(array_agg(id), '{}') into ids from profiles where team = 'B' and active and role = 'staff';
  if array_length(ids, 1) > 0 then
    perform notify_users(ids, 'เปลี่ยนเวลากะทีม B',
      'ตั้งแต่ ' || to_char(p_from, 'DD/MM/') || (extract(year from p_from)::int + 543) ||
      ' กะกลางวัน ' || to_char(p_day_s, 'HH24.MI') || '–' || to_char(p_day_e, 'HH24.MI') ||
      ' · กะกลางคืน ' || to_char(p_night_s, 'HH24.MI') || '–' || to_char(p_night_e, 'HH24.MI'), '');
  end if;
end $$;

-- ยกเลิกการเปลี่ยนเวลาที่ยังไม่ถึงวัน
create or replace function public.admin_del_shift_b(p_from date)
returns void language plpgsql security definer set search_path to 'public' as $$
declare today date := (now() at time zone 'Asia/Bangkok')::date; n int; ids uuid[];
begin
  if not is_admin() then raise exception 'เฉพาะผู้ดูแลระบบ'; end if;
  if p_from is null or p_from <= today then raise exception 'ยกเลิกได้เฉพาะที่ยังไม่ถึงวันเริ่ม'; end if;
  delete from shift_times where shift_id in ('B1','B2') and from_date = p_from;
  get diagnostics n = row_count;
  if n = 0 then raise exception 'ไม่พบการเปลี่ยนเวลานี้'; end if;
  select coalesce(array_agg(id), '{}') into ids from profiles where team = 'B' and active and role = 'staff';
  if array_length(ids, 1) > 0 then
    perform notify_users(ids, 'ยกเลิกการเปลี่ยนเวลากะทีม B', 'ที่จะเริ่ม ' || to_char(p_from, 'DD/MM/') || (extract(year from p_from)::int + 543) || ' · ใช้เวลาเดิมต่อ', '');
  end if;
end $$;

revoke all on function public.shift_st(date, text), public.shift_et(date, text) from public, anon;
grant execute on function public.shift_st(date, text), public.shift_et(date, text) to authenticated;
revoke all on function public.admin_set_shift_b(date, time, time, time, time), public.admin_del_shift_b(date) from public, anon;
grant execute on function public.admin_set_shift_b(date, time, time, time, time), public.admin_del_shift_b(date) to authenticated;
