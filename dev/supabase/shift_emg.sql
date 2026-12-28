-- กะฉุกเฉินทีม A (28 ธ.ค. 2569) — เปลี่ยนเวลากะชั่วคราวเป็นช่วงวัน
-- กะ 08.30 (A1) → 19.00–04.00 หรือ 21.00–06.00 · กะอื่น (A2 A3 A4) → 21.00–06.00
-- คนเดิมอยู่กะเดิม เปลี่ยนแค่เวลาของวันนั้น → ทุกฟังก์ชันที่ใช้ shift_st/shift_et/shift_start/shift_end
-- (ลงเวลา สาย/ออกก่อน เตือน สรุป demo) ใช้เวลาฉุกเฉินเอง · ไม่บังคับเขตลงเวลา (zone_req)
-- เฉพาะวัน จ.–ศ. ที่ทีม A ทำงาน (team_works) · เริ่มได้ตั้งแต่วันนี้ · ช่วงยาวสุด 62 วัน

create table if not exists public.shift_day_times(
  work_date date not null,
  shift_id text not null references public.shifts(id),
  start_time time not null,
  end_time time not null,
  set_by uuid,
  set_at timestamptz not null default now(),
  primary key (work_date, shift_id)
);
alter table public.shift_day_times enable row level security;
drop policy if exists shift_day_times_read on public.shift_day_times;
create policy shift_day_times_read on public.shift_day_times for select to authenticated using (true);
revoke all on public.shift_day_times from anon;

-- เวลาของกะในวันนั้น: ฉุกเฉินรายวัน → เวลาตามวันที่มีผล (shift_times) → เวลาตั้งต้น (shifts)
create or replace function public.shift_st(p_date date, p_shift text)
 returns time language sql stable set search_path to 'public' as $$
  select coalesce((select x.start_time from public.shift_day_times x where x.work_date = p_date and x.shift_id = p_shift),
                  (select t.start_time from public.shift_times t where t.shift_id = p_shift and t.from_date <= p_date order by t.from_date desc limit 1),
                  (select s.start_time from public.shifts s where s.id = p_shift));
$$;
create or replace function public.shift_et(p_date date, p_shift text)
 returns time language sql stable set search_path to 'public' as $$
  select coalesce((select x.end_time from public.shift_day_times x where x.work_date = p_date and x.shift_id = p_shift),
                  (select t.end_time from public.shift_times t where t.shift_id = p_shift and t.from_date <= p_date order by t.from_date desc limit 1),
                  (select s.end_time from public.shifts s where s.id = p_shift));
$$;

-- เขตลงเวลา: วันที่เป็นกะฉุกเฉินไม่บังคับ (เหมือนกะกลางคืนอื่น)
create or replace function public.zone_req(p_date date, p_shift text)
 returns boolean language sql stable security definer set search_path to 'public' as $$
  select coalesce(s.zone_on, false)
     and jsonb_array_length(coalesce(s.zone_places, '[]'::jsonb)) > 0
     and not exists (select 1 from holidays h where h.d = p_date)
     and not exists (select 1 from shift_day_times x where x.work_date = p_date and x.shift_id = p_shift)
     and coalesce(s.zone_rules -> p_shift, '[]'::jsonb) @> to_jsonb(extract(dow from p_date)::int)
  from settings s where s.id = 1
$$;

-- คนที่ทำงานกะนั้นวันนั้น (ทำแทน/ไม่มีคน → ตาม overrides · ปกติ → regular_of)
create or replace function public.slot_worker(p_date date, p_shift text)
 returns uuid language sql stable security definer set search_path to 'public' as $$
  select case when exists(select 1 from overrides o where o.work_date = p_date and o.shift_id = p_shift)
              then (select o.cover from overrides o where o.work_date = p_date and o.shift_id = p_shift)
              else regular_of(p_date, p_shift) end
$$;
revoke all on function public.slot_worker(date, text) from public, anon, authenticated;

-- ตั้งกะฉุกเฉิน: p_times = {"A1":"19:00"|"21:00"|"", "A2":"21:00"|"", ...} ("" = เวลาปกติ)
-- กะที่มีคนลงเวลาไปแล้ว (เช่นกะเช้าของวันนี้) ข้ามไป ไม่เปลี่ยน · คืนค่า {days, skipped}
create or replace function public.admin_set_shift_emg(p_from date, p_to date, p_times jsonb)
 returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare t date := (now() at time zone 'Asia/Bangkok')::date; d date; sid text; v text; n int := 0; k int := 0;
  st time; who uuid; ids uuid[] := '{}'; lines text := ''; any_on boolean := false;
begin
  if not is_admin() then raise exception 'เฉพาะผู้ดูแลระบบ'; end if;
  if p_from is null or p_to is null then raise exception 'เลือกวันที่ให้ครบ'; end if;
  if p_from < t then raise exception 'เลือกวันเริ่มตั้งแต่วันนี้เป็นต้นไป'; end if;
  if p_to < p_from then raise exception 'วันสิ้นสุดต้องไม่ก่อนวันเริ่ม'; end if;
  if p_to > p_from + 61 then raise exception 'ตั้งได้ครั้งละไม่เกิน 62 วัน'; end if;
  foreach sid in array array['A1','A2','A3','A4'] loop
    v := coalesce(p_times ->> sid, '');
    if v = '' then continue; end if;
    if not (v = '21:00' or (sid = 'A1' and v = '19:00')) then raise exception 'เวลากะฉุกเฉินไม่ถูกต้อง'; end if;
    any_on := true;
  end loop;
  if not any_on then raise exception 'เลือกกะที่จะเปลี่ยนเวลาอย่างน้อย 1 กะ'; end if;
  for d in select g::date from generate_series(p_from, p_to, interval '1 day') g loop
    if not team_works('A', d) then continue; end if;
    n := n + 1;
    foreach sid in array array['A1','A2','A3','A4'] loop
      v := coalesce(p_times ->> sid, '');
      -- กะที่มีคนลงเวลาไปแล้ว: ไม่เปลี่ยน (ข้าม)
      if exists(select 1 from attendance a where a.work_date = d and a.shift_id = sid) then
        if v is distinct from coalesce((select to_char(x.start_time,'HH24:MI') from shift_day_times x where x.work_date = d and x.shift_id = sid), '') then k := k + 1; end if;
        continue;
      end if;
      if v = '' then
        delete from shift_day_times where work_date = d and shift_id = sid;
      else
        st := v::time;
        insert into shift_day_times(work_date, shift_id, start_time, end_time, set_by)
        values (d, sid, st, st + interval '9 hours', auth.uid())
        on conflict (work_date, shift_id) do update set start_time = excluded.start_time, end_time = excluded.end_time, set_by = excluded.set_by, set_at = now();
        who := slot_worker(d, sid);
        if who is not null and not who = any(ids) then ids := ids || who; end if;
      end if;
    end loop;
  end loop;
  if n = 0 then raise exception 'ทีม A ไม่ทำงานในช่วงที่เลือก'; end if;
  foreach sid in array array['A1','A2','A3','A4'] loop
    v := coalesce(p_times ->> sid, '');
    if v <> '' then
      lines := lines || case when lines = '' then '' else ' · ' end || 'กะ ' || to_char((select start_time from shifts where id = sid),'HH24.MI')
               || ' → ' || to_char(v::time,'HH24.MI') || '–' || to_char(v::time + interval '9 hours','HH24.MI');
    end if;
  end loop;
  perform notify_users(ids, 'กะฉุกเฉินทีม A',
    to_char(p_from,'DD/MM/') || (extract(year from p_from)::int + 543) || case when p_to > p_from then ' – ' || to_char(p_to,'DD/MM/') || (extract(year from p_to)::int + 543) else '' end
    || ' · ' || lines, 'warn');
  return jsonb_build_object('days', n, 'skipped', k);
end $$;

-- ยกเลิกกะฉุกเฉินในช่วงวัน (เฉพาะวันนี้เป็นต้นไป และกะที่ยังไม่มีคนลงเวลา)
create or replace function public.admin_del_shift_emg(p_from date, p_to date)
 returns integer language plpgsql security definer set search_path to 'public' as $$
declare t date := (now() at time zone 'Asia/Bangkok')::date; n int; ids uuid[];
begin
  if not is_admin() then raise exception 'เฉพาะผู้ดูแลระบบ'; end if;
  if p_from is null or p_to is null or p_to < p_from then raise exception 'เลือกวันที่ให้ครบ'; end if;
  select coalesce(array_agg(distinct w) filter (where w is not null), '{}') into ids
    from (select slot_worker(x.work_date, x.shift_id) w from shift_day_times x
          where x.work_date between greatest(p_from, t) and p_to
            and not exists(select 1 from attendance a where a.work_date = x.work_date and a.shift_id = x.shift_id)) q;
  delete from shift_day_times x
   where x.work_date between greatest(p_from, t) and p_to
     and not exists(select 1 from attendance a where a.work_date = x.work_date and a.shift_id = x.shift_id);
  get diagnostics n = row_count;
  if n = 0 then raise exception 'ไม่มีกะฉุกเฉินที่ยกเลิกได้ในช่วงนี้'; end if;
  perform notify_users(ids, 'ยกเลิกกะฉุกเฉินทีม A',
    to_char(greatest(p_from, t),'DD/MM/') || (extract(year from greatest(p_from, t))::int + 543)
    || case when p_to > greatest(p_from, t) then ' – ' || to_char(p_to,'DD/MM/') || (extract(year from p_to)::int + 543) else '' end
    || ' · กลับไปใช้เวลากะปกติ', 'warn');
  return n;
end $$;

revoke all on function public.admin_set_shift_emg(date, date, jsonb) from public, anon;
revoke all on function public.admin_del_shift_emg(date, date) from public, anon;
grant execute on function public.admin_set_shift_emg(date, date, jsonb) to authenticated;
grant execute on function public.admin_del_shift_emg(date, date) to authenticated;
