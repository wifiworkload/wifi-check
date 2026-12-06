-- migration: staff_no_location (6 ธ.ค. 2569)
-- 1) พนักงานไม่เห็นตำแหน่งของตัวเอง: อ่านตาราง attendance_locations ได้เฉพาะผู้ดูแล
--    (พนักงานยังบันทึกตำแหน่งได้ผ่าน set_my_location ซึ่งเป็น SECURITY DEFINER)
-- 2) Mode DEMO ให้เหมือนของจริง:
--    - เวลาเข้า/ออกมีวินาที · คิดนาทีสาย/ออกก่อนด้วยสูตรเดียวกับ check_in / check_out
--    - ยังมีกะที่ไม่ได้ออกงาน (≤ 12 ชม.หลังจบกะ) → เข้างานกะถัดไปไม่ได้ เหมือน check_in
--    - ตำแหน่ง: ชื่อสถานที่รูปแบบเดียวกับ OpenStreetMap (คั่นด้วย ,) · บันทึกหลังกดลงเวลา 2–9 วินาที
--      อ่านไม่ได้ ~2% (unavailable) + หมดเวลา ~1% (timeout)
--    - ลาป่วย 1–3 วัน · เพิ่มลากิจ (1 วัน ล่วงหน้า 1–7 วัน)
-- 3) ทุกการเข้า/ออกงาน แจ้งเตือนหาผู้ดูแล (to_ids = '{}' → เฉพาะผู้ดูแลเห็น + Web Push) ไม่ส่งหาพนักงานคนอื่นหรือตัวเอง
--    ถ้าสาย/ออกก่อน ใช้แจ้งเตือน "เข้างานสาย"/"ออกงานก่อนเวลา" แทน (ผู้ดูแลได้ 1 อันต่อครั้ง ไม่ซ้ำ)
--    และแจ้งสาย/ออกก่อน ก็ส่งหาผู้ดูแลอย่างเดียวแล้ว (เดิมส่งหาตัวพนักงานด้วย)
--    ข้อความ: "<ชื่อ> เข้างานเวลา HH.MI · กะ HH.MI · DD/MM" / "<ชื่อ> ออกงานเวลา ..." · Mode DEMO ส่งแบบเดียวกัน

drop policy if exists attendance_locations_read on public.attendance_locations;
create policy attendance_locations_read on public.attendance_locations for select using (is_admin());

create or replace function public.demo_loc(p_att uuid, p_emp uuid, p_kind text, p_ts timestamptz, p_seed text)
returns void language plpgsql security definer set search_path = public as $$
declare s text := p_seed || p_kind; g double precision := demo_rand(p_seed || p_kind || 'g');
  t timestamptz := p_ts + make_interval(secs => 2 + floor(demo_rand(p_seed || p_kind || 'lag') * 8)::int);
begin
  if g < 0.03 then
    insert into attendance_locations(att_id,kind,emp,status,created_at)
    values (p_att, p_kind, p_emp, case when g < 0.02 then 'unavailable' else 'timeout' end, t) on conflict do nothing;
  else
    insert into attendance_locations(att_id,kind,emp,status,lat,lng,acc,place,created_at)
    values (p_att, p_kind, p_emp, 'ok',
            13.74370 + (demo_rand(s || 'la') - 0.5) * 0.0009,
            100.54800 + (demo_rand(s || 'lo') - 0.5) * 0.0009,
            8 + floor(demo_rand(s || 'ac') * 28)::int,
            'อาคารสำนักงานตัวอย่าง (DEMO), ถนนเพลินจิต, แขวงลุมพินี, เขตปทุมวัน, กรุงเทพมหานคร',
            t)
    on conflict do nothing;
  end if;
end $$;
revoke all on function public.demo_loc(uuid,uuid,text,timestamptz,text) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.demo_tick(p_now timestamp with time zone DEFAULT now())
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  st settings; today date := (p_now at time zone 'Asia/Bangkok')::date; d date; sh shifts; ov overrides;
  w uuid; e profiles; a attendance; seed text; r double precision; inm int; outm int;
  s_ts timestamptz; e_ts timestamptz; p_in timestamptz; p_out timestamptz; n int := 0;
  lt text; lf date; lto date; k int; used int; quota int; why text; late int; early int;
begin
  select * into st from settings where id = 1;
  if not coalesce(st.demo_on,false) or st.demo_from is null or st.demo_to is null then return 0; end if;
  if today < st.demo_from or today > st.demo_to + 1 then return 0; end if;

  for d in select x::date from generate_series(today - 1, today, interval '1 day') x loop
    if d < st.demo_from or d > st.demo_to then continue; end if;
    for sh in select * from shifts order by id loop
      if not team_works(sh.team, d) then continue; end if;
      ov := null;
      select * into ov from overrides where work_date = d and shift_id = sh.id;
      if ov.work_date is not null then w := ov.cover; else w := regular_of(d, sh.id); end if;
      if w is null then continue; end if;
      e := null;
      select * into e from profiles where id = w and active and role = 'staff' and team in ('A','B');
      if e.id is null then continue; end if; -- Operation / ผู้ดูแล ที่มาทำแทน: ไม่ต้องลงเวลา
      if exists(select 1 from leaves where emp = w and status in ('pending','approved') and d between from_date and to_date) then continue; end if;
      s_ts := shift_start(d, sh.id); e_ts := shift_end(d, sh.id);
      seed := w::text || d::text || sh.id;
      a := null;
      select * into a from attendance where work_date = d and shift_id = sh.id;
      if a.id is null then
        r := demo_rand(seed || 'in');
        if r < 0.01 then continue; end if; -- ลืมเข้างาน (น้อยมาก ~1%)
        if r < 0.15 then inm := st.late_after + 1 + floor(demo_rand(seed || 'L') * 20)::int;       -- สาย
        elsif r < 0.30 then inm := floor(demo_rand(seed || 'G') * (st.late_after + 1))::int;        -- ช้านิดหน่อย ยังไม่สาย
        else inm := -(1 + floor(demo_rand(seed || 'E') * least(greatest(st.open_before - 1, 1), 25))::int); -- มาก่อนเวลา
        end if;
        p_in := s_ts + make_interval(mins => inm, secs => floor(demo_rand(seed || 'is') * 60)::int); -- เวลาจริงมีวินาที
        if p_now < p_in or p_in > e_ts then continue; end if;
        -- เหมือน check_in: ยังมีกะที่ไม่ได้ออกงาน (ภายใน 12 ชม.หลังจบกะ) → ลงเวลาเข้าไม่ได้
        if exists(select 1 from attendance x where x.emp = w and x.check_out is null
                  and shift_end(x.work_date, x.shift_id) + interval '12 hours' > p_in) then continue; end if;
        late := floor(extract(epoch from (p_in - s_ts)) / 60);   -- สูตรเดียวกับ check_in
        insert into attendance(emp,work_date,shift_id,check_in,late_min,late_flag,is_cover,demo)
        values (w, d, sh.id, p_in, greatest(0,late), late > st.late_after, ov.work_date is not null, true)
        on conflict do nothing returning * into a;
        if a.id is null then continue; end if;
        n := n + 1;
        perform demo_loc(a.id, w, 'in', p_in, seed);
        if a.late_flag then
          perform demo_note('{}','เข้างานสาย',e.name||' เข้างานสาย '||a.late_min||' นาที (กะ '||to_char(sh.start_time,'HH24.MI')||' · '||to_char(d,'DD/MM')||')','warn');
        else
          perform demo_note('{}','ลงเวลาเข้างาน',e.name||' เข้างานเวลา '||to_char(p_in at time zone 'Asia/Bangkok','HH24.MI')||' · กะ '||to_char(sh.start_time,'HH24.MI')||' · '||to_char(d,'DD/MM'),'');
        end if;
      end if;
      if a.demo and a.check_out is null then
        r := demo_rand(seed || 'out');
        if r < 0.01 then continue; end if; -- ลืมออกงาน (น้อยมาก ~1%)
        if r < 0.12 then outm := -(5 + floor(demo_rand(seed || 'O') * 55)::int); -- ออกก่อน
        else outm := floor(demo_rand(seed || 'P') * 20)::int;                     -- ออกตรงเวลา/เลยนิดหน่อย
        end if;
        p_out := e_ts + make_interval(mins => outm, secs => floor(demo_rand(seed || 'os') * 60)::int);
        if p_now < p_out then continue; end if;
        early := floor(extract(epoch from (e_ts - p_out)) / 60);  -- สูตรเดียวกับ check_out
        update attendance set check_out = p_out, early_min = greatest(0,early), early_flag = early > 0 where id = a.id returning * into a;
        n := n + 1;
        perform demo_loc(a.id, w, 'out', p_out, seed);
        if a.early_flag then
          perform demo_note('{}','ออกงานก่อนเวลา',e.name||' ออกงานก่อนเวลา '||a.early_min||' นาที ('||to_char(d,'DD/MM')||')','warn');
        else
          perform demo_note('{}','ลงเวลาออกงาน',e.name||' ออกงานเวลา '||to_char(p_out at time zone 'Asia/Bangkok','HH24.MI')||' · กะ '||to_char(sh.start_time,'HH24.MI')||' · '||to_char(d,'DD/MM'),'');
        end if;
      end if;
    end loop;
  end loop;

  if today <= st.demo_to and (p_now at time zone 'Asia/Bangkok')::time >= time '06:00' then
    for e in select * from profiles where active and role = 'staff' and team in ('A','B') and shift_id is not null order by id loop
      if exists(select 1 from leaves where emp = e.id and demo and (created_at at time zone 'Asia/Bangkok')::date = today) then continue; end if;
      r := demo_rand(e.id::text || today::text || 'leave');
      if r < 0.015 then
        lt := 'sick'; lf := today; lto := today + floor(demo_rand(e.id::text || today::text || 'sd') * 3)::int; -- ลาป่วย 1–3 วัน (เหมือนของจริง)
        if not exists(select 1 from leave_slots(e.id, today, today) s where p_now < shift_start(s.work_date, s.shift_id)) then continue; end if;
        why := (array['มีไข้ ปวดหัว','ไข้หวัด','ท้องเสีย','ปวดท้อง ไปหาหมอ'])[1 + floor(demo_rand(e.id::text || today::text || 'sw') * 4)::int];
      elsif r < 0.045 then
        lt := 'vac'; lf := today + 3 + floor(demo_rand(e.id::text || today::text || 'vd') * 10)::int;
        lto := lf + floor(demo_rand(e.id::text || today::text || 'vl') * 2)::int;
        if lto > st.demo_to then continue; end if;
        why := (array['พักผ่อนกับครอบครัว','กลับบ้านต่างจังหวัด','ไปเที่ยว','ธุระส่วนตัวกับครอบครัว'])[1 + floor(demo_rand(e.id::text || today::text || 'vw') * 4)::int];
      elsif r < 0.06 then
        lt := 'per'; lf := today + 1 + floor(demo_rand(e.id::text || today::text || 'pd') * 7)::int; lto := lf; -- ลากิจ 1 วัน
        if lto > st.demo_to then continue; end if;
        why := (array['ติดต่อราชการ','พาพ่อแม่ไปหาหมอ','ติดต่อธนาคาร','ธุระส่วนตัว'])[1 + floor(demo_rand(e.id::text || today::text || 'pw') * 4)::int];
      else
        continue;
      end if;
      select count(*) into k from leave_slots(e.id, lf, lto);
      if k = 0 then continue; end if;
      if exists(select 1 from leaves where emp = e.id and status in ('pending','approved') and from_date <= lto and to_date >= lf) then continue; end if;
      quota := leave_quota_of(e.id, extract(year from lf)::int, lt);
      select coalesce(sum(days),0) into used from leaves
       where emp = e.id and type = lt and status in ('pending','approved') and extract(year from from_date) = extract(year from lf);
      if used + k > quota then continue; end if;
      insert into leaves(emp,type,from_date,to_date,days,reason,demo,created_at) values (e.id,lt,lf,lto,k,left(why,120),true,p_now);
      perform demo_note('{}', 'คำขอลาใหม่', e.name||' ขอลา รออนุมัติ ('||k||' วัน)', '');
      n := n + 1;
    end loop;
  end if;
  return n;
end $function$;

CREATE OR REPLACE FUNCTION public.check_in(p_date date, p_shift text)
 RETURNS attendance
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  me public.profiles; st settings; sh shifts; ov overrides;
  t timestamptz := now(); s_ts timestamptz; e_ts timestamptz;
  works uuid; is_cov boolean := false; late int; rec public.attendance;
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

  late := floor(extract(epoch from (t - s_ts)) / 60);
  insert into attendance(emp,work_date,shift_id,check_in,late_min,late_flag,is_cover)
  values (me.id,p_date,p_shift,t,greatest(0,late),late > st.late_after,is_cov)
  returning * into rec;

  if rec.late_flag then
    perform notify_users('{}','เข้างานสาย',me.name||' เข้างานสาย '||rec.late_min||' นาที (กะ '||to_char(sh.start_time,'HH24.MI')||' · '||to_char(p_date,'DD/MM')||')','warn');
  else
    -- แจ้งผู้ดูแลเท่านั้น (to_ids ว่าง)
    perform notify_users('{}','ลงเวลาเข้างาน',me.name||' เข้างานเวลา '||to_char(t at time zone 'Asia/Bangkok','HH24.MI')||' · กะ '||to_char(sh.start_time,'HH24.MI')||' · '||to_char(p_date,'DD/MM'),'');
  end if;
  return rec;
exception when unique_violation then
  raise exception 'ลงเวลาเข้างานกะนี้ไปแล้ว';
end $function$;

CREATE OR REPLACE FUNCTION public.check_out(p_id uuid)
 RETURNS attendance
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare rec public.attendance; me public.profiles; e_ts timestamptz; t timestamptz := now(); early int; sst time;
begin
  select * into me from profiles where id = auth.uid() and active;
  select * into rec from attendance where id = p_id and emp = auth.uid();
  if rec.id is null then raise exception 'ไม่พบรายการเข้างาน'; end if;
  if rec.check_out is not null then raise exception 'ออกงานไปแล้ว'; end if;
  e_ts := shift_end(rec.work_date, rec.shift_id);
  early := floor(extract(epoch from (e_ts - t)) / 60);
  update attendance set check_out = t, early_min = greatest(0,early), early_flag = early > 0
   where id = p_id returning * into rec;
  if rec.early_flag then
    perform notify_users('{}','ออกงานก่อนเวลา',me.name||' ออกงานก่อนเวลา '||rec.early_min||' นาที ('||to_char(rec.work_date,'DD/MM')||')','warn');
  else
    -- แจ้งผู้ดูแลเท่านั้น (to_ids ว่าง)
    select start_time into sst from shifts where id = rec.shift_id;
    perform notify_users('{}','ลงเวลาออกงาน',me.name||' ออกงานเวลา '||to_char(t at time zone 'Asia/Bangkok','HH24.MI')||' · กะ '||to_char(sst,'HH24.MI')||' · '||to_char(rec.work_date,'DD/MM'),'');
  end if;
  return rec;
end $function$;

-- ชื่อสถานที่ของแถว DEMO เดิม → รูปแบบใหม่ (เฉพาะแถวที่ demo สร้าง)
update public.attendance_locations set place = 'อาคารสำนักงานตัวอย่าง (DEMO), ถนนเพลินจิต, แขวงลุมพินี, เขตปทุมวัน, กรุงเทพมหานคร'
 where place = 'อาคารสำนักงานตัวอย่าง (DEMO) ถนนเพลินจิต แขวงลุมพินี เขตปทุมวัน กรุงเทพมหานคร';
