-- ล็อกตำแหน่งตอนลงเวลา (28 ธ.ค. 2569) — migration loc_lock
--
-- ปัญหาเดิม: ตำแหน่งบันทึกแยกทีหลังผ่าน set_my_location (ภายใน 30 นาที ส่งซ้ำทับได้ ทั้งพิกัดและชื่อสถานที่)
--   → คนที่รู้วิธี กดเข้างานจากที่อื่น แล้วส่งตำแหน่ง "ที่ทำงาน" ไปทับได้
-- แก้:
--   1) check_in / check_out บันทึกตำแหน่งเองทันทีตอนกด (พิกัดชุดเดียวกับที่ใช้ตรวจเขตลงเวลา) ผ่าน loc_put
--      รับ p_loc = สถานะจากเครื่องเมื่ออ่านพิกัดไม่ได้ (denied/unavailable/timeout/unsupported)
--      พิกัดผิดรูป (เกินช่วง) → บันทึกเป็น "อ่านค่าไม่ได้"
--   2) บันทึกได้ครั้งเดียว (on conflict do nothing) แก้ทีหลังไม่ได้
--   3) set_my_location: เติมได้แค่ "ชื่อสถานที่" ครั้งเดียว ภายใน 5 นาทีหลังกด · เปลี่ยนพิกัด/สถานะไม่ได้
--      (หน้าเว็บรุ่นเก่าที่ยังค้างในเครื่อง: ตอนอ่านพิกัดไม่ได้ ยังบันทึกสถานะ "อ่านค่าไม่ได้" ได้ แต่ส่งพิกัดใหม่ไม่ได้)
--   หน้าเว็บผู้ดูแล: แสดง "ในเขต / นอกเขต ห่าง N" คำนวณจากพิกัดที่บันทึกตอนกด (ชื่อสถานที่มาจากเครื่องพนักงาน)
--   demo_tick / demo_loc ไม่เปลี่ยน (ใส่ตำแหน่งจำลองเอง on conflict do nothing อยู่แล้ว)

create or replace function public.loc_put(p_att uuid, p_kind text, p_emp uuid,
  p_lat double precision, p_lng double precision, p_acc integer, p_loc text)
 returns void language plpgsql security definer set search_path to 'public'
as $function$
declare st text;
begin
  if p_lat is not null and p_lng is not null then
    if p_lat between -90 and 90 and p_lng between -180 and 180 then
      insert into attendance_locations(att_id, kind, emp, status, lat, lng, acc)
      values (p_att, p_kind, p_emp, 'ok', p_lat, p_lng, least(greatest(coalesce(p_acc, 0), 0), 100000))
      on conflict (att_id, kind) do nothing;
      return;
    end if;
    st := 'unavailable';
  elsif p_loc in ('denied', 'unavailable', 'timeout', 'unsupported') then
    st := p_loc;
  else
    return; -- ผู้ดูแลปิดการขอตำแหน่ง / หน้าเว็บรุ่นเก่า
  end if;
  insert into attendance_locations(att_id, kind, emp, status)
  values (p_att, p_kind, p_emp, st)
  on conflict (att_id, kind) do nothing;
end $function$;

drop function if exists public.check_in(date, text, double precision, double precision, integer);
CREATE OR REPLACE FUNCTION public.check_in(p_date date, p_shift text, p_lat double precision DEFAULT NULL::double precision, p_lng double precision DEFAULT NULL::double precision, p_acc integer DEFAULT NULL::integer, p_loc text DEFAULT NULL::text)
 RETURNS attendance
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  me public.profiles; st settings; sh shifts; ov overrides;
  t timestamptz := now(); s_ts timestamptz; e_ts timestamptz;
  works uuid; is_cov boolean := false; late int; rec public.attendance; zm text;
begin
  select * into me from profiles where id = auth.uid() and active;
  if me.id is null then raise exception 'บัญชีนี้ไม่ได้ใช้งาน'; end if;
  select * into st from settings where id = 1;
  select * into sh from shifts where id = p_shift;
  if sh.id is null then raise exception 'ไม่พบกะนี้'; end if;
  if not team_works(sh.team, p_date) then raise exception 'ทีมนี้ไม่ทำงานวันดังกล่าว'; end if;

  select * into ov from overrides where work_date = p_date and shift_id = p_shift;
  if ov.work_date is not null then works := ov.cover; is_cov := true; else works := regular_of(p_date, p_shift); end if;
  if works is distinct from me.id then raise exception 'คุณไม่ได้อยู่ในกะนี้'; end if;
  if exists(select 1 from attendance where work_date = p_date and shift_id = p_shift and emp = me.id) then
    raise exception 'ลงเวลาเข้างานกะนี้ไปแล้ว';
  end if;

  s_ts := shift_start(p_date, p_shift); e_ts := shift_end(p_date, p_shift);
  if t < s_ts - make_interval(mins => st.open_before) then raise exception 'ยังไม่ถึงเวลาเปิดให้ลงเวลา'; end if;
  if t > e_ts then raise exception 'กะนี้สิ้นสุดแล้ว'; end if;
  if exists(select 1 from attendance a where a.emp = me.id and a.check_out is null
            and shift_end(a.work_date, a.shift_id) + interval '12 hours' > t) then
    raise exception 'ยังมีกะที่ไม่ได้ออกงาน';
  end if;
  -- เขตลงเวลา
  if zone_req(p_date, p_shift) then
    zm := zone_miss(p_lat, p_lng, p_acc);
    if zm is not null then raise exception '%', zm; end if;
  end if;

  late := floor(extract(epoch from (t - s_ts)) / 60);
  insert into attendance(emp,work_date,shift_id,check_in,late_min,late_flag,is_cover)
  values (me.id,p_date,p_shift,t,greatest(0,late),late > st.late_after,is_cov)
  returning * into rec;
  -- ตำแหน่งตอนกด (บันทึกครั้งเดียว แก้ทีหลังไม่ได้)
  perform loc_put(rec.id, 'in', me.id, p_lat, p_lng, p_acc, p_loc);

  if rec.late_flag then
    perform notify_users('{}','เข้างานสาย',me.name||' เข้างานสาย '||rec.late_min||' นาที (กะ '||to_char(sh.start_time,'HH24.MI')||' · '||to_char(p_date,'DD/MM')||')','warn');
  else
    perform notify_users('{}','ลงเวลาเข้างาน',me.name||' เข้างานเวลา '||to_char(t at time zone 'Asia/Bangkok','HH24.MI')||' · กะ '||to_char(sh.start_time,'HH24.MI')||' · '||to_char(p_date,'DD/MM'),'');
  end if;
  return rec;
exception when unique_violation then
  raise exception 'ลงเวลาเข้างานกะนี้ไปแล้ว';
end $function$;

drop function if exists public.check_out(uuid, double precision, double precision, integer);
CREATE OR REPLACE FUNCTION public.check_out(p_id uuid, p_lat double precision DEFAULT NULL::double precision, p_lng double precision DEFAULT NULL::double precision, p_acc integer DEFAULT NULL::integer, p_loc text DEFAULT NULL::text)
 RETURNS attendance
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare rec public.attendance; me public.profiles; e_ts timestamptz; t timestamptz := now(); early int; sst time; zm text;
begin
  select * into me from profiles where id = auth.uid() and active;
  select * into rec from attendance where id = p_id and emp = auth.uid();
  if rec.id is null then raise exception 'ไม่พบรายการเข้างาน'; end if;
  if rec.check_out is not null then raise exception 'ออกงานไปแล้ว'; end if;
  -- เขตลงเวลา
  if zone_req(rec.work_date, rec.shift_id) then
    zm := zone_miss(p_lat, p_lng, p_acc);
    if zm is not null then raise exception '%', zm; end if;
  end if;
  e_ts := shift_end(rec.work_date, rec.shift_id);
  early := floor(extract(epoch from (e_ts - t)) / 60);
  update attendance set check_out = t, early_min = greatest(0,early), early_flag = early > 0
   where id = p_id returning * into rec;
  -- ตำแหน่งตอนกด (บันทึกครั้งเดียว แก้ทีหลังไม่ได้)
  perform loc_put(rec.id, 'out', rec.emp, p_lat, p_lng, p_acc, p_loc);
  if rec.early_flag then
    perform notify_users('{}','ออกงานก่อนเวลา',me.name||' ออกงานก่อนเวลา '||rec.early_min||' นาที ('||to_char(rec.work_date,'DD/MM')||')','warn');
  else
    select start_time into sst from shifts where id = rec.shift_id;
    perform notify_users('{}','ลงเวลาออกงาน',me.name||' ออกงานเวลา '||to_char(t at time zone 'Asia/Bangkok','HH24.MI')||' · กะ '||to_char(sst,'HH24.MI')||' · '||to_char(rec.work_date,'DD/MM'),'');
  end if;
  return rec;
end $function$;

CREATE OR REPLACE FUNCTION public.set_my_location(p_att uuid, p_kind text, p_status text, p_lat double precision DEFAULT NULL::double precision, p_lng double precision DEFAULT NULL::double precision, p_acc integer DEFAULT NULL::integer, p_place text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a attendance; l attendance_locations; t timestamptz; pl text := nullif(btrim(coalesce(p_place, '')), '');
begin
  select * into a from attendance where id = p_att;
  if not found or a.emp is distinct from auth.uid() then raise exception 'ไม่พบรายการเข้างาน'; end if;
  if p_kind not in ('in','out') then raise exception 'คำสั่งไม่ถูกต้อง'; end if;
  t := case when p_kind = 'in' then a.check_in else a.check_out end;
  if t is null or t < now() - interval '5 minutes' then raise exception 'หมดเวลาบันทึกตำแหน่ง'; end if;
  select * into l from attendance_locations where att_id = p_att and kind = p_kind;
  if found then
    -- พิกัด/สถานะบันทึกไว้ตอนกดเข้า/ออกงานแล้ว แก้ไม่ได้ · เติมได้แค่ชื่อสถานที่ ครั้งเดียว
    if l.status = 'ok' and l.place is null and pl is not null then
      update attendance_locations set place = left(pl, 200) where att_id = p_att and kind = p_kind;
    end if;
    return;
  end if;
  -- หน้าเว็บรุ่นเก่า (ตอนกดไม่ได้ส่งสถานะมา): บันทึกได้เฉพาะ "ไม่อนุญาต/อ่านค่าไม่ได้" · พิกัดต้องมากับการกดเข้า/ออกงานเท่านั้น
  if p_status in ('denied','unavailable','timeout','unsupported') then
    insert into attendance_locations(att_id, kind, emp, status)
    values (p_att, p_kind, a.emp, p_status)
    on conflict (att_id, kind) do nothing;
  end if;
end $function$;

revoke execute on function public.loc_put(uuid, text, uuid, double precision, double precision, integer, text) from public, anon, authenticated;
revoke execute on function public.check_in(date, text, double precision, double precision, integer, text) from public, anon;
grant execute on function public.check_in(date, text, double precision, double precision, integer, text) to authenticated;
revoke execute on function public.check_out(uuid, double precision, double precision, integer, text) from public, anon;
grant execute on function public.check_out(uuid, double precision, double precision, integer, text) to authenticated;
revoke execute on function public.set_my_location(uuid, text, text, double precision, double precision, integer, text) from public, anon;
grant execute on function public.set_my_location(uuid, text, text, double precision, double precision, integer, text) to authenticated;
