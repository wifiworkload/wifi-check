-- migration: demo_location (6 ธ.ค. 2569)
-- Mode DEMO ใส่ตำแหน่งตอนเข้า/ออกงานด้วย (ตาราง attendance_locations) ให้ผู้ดูแลเห็นเหมือนของจริง
-- จุดสมมติ: อาคารสำนักงานตัวอย่าง (DEMO) ถนนเพลินจิต · สุ่มรอบจุดไม่เกิน ~50 ม. · ±8–35 ม. · ~3% อ่านตำแหน่งไม่ได้
-- ลบตาม attendance อัตโนมัติ (FK on delete cascade) → admin_demo_clear ไม่ต้องแก้

create or replace function public.demo_loc(p_att uuid, p_emp uuid, p_kind text, p_ts timestamptz, p_seed text)
returns void language plpgsql security definer set search_path = public as $$
declare s text := p_seed || p_kind;
begin
  if demo_rand(s || 'g') < 0.03 then
    insert into attendance_locations(att_id,kind,emp,status,created_at)
    values (p_att, p_kind, p_emp, 'unavailable', p_ts) on conflict do nothing;
  else
    insert into attendance_locations(att_id,kind,emp,status,lat,lng,acc,place,created_at)
    values (p_att, p_kind, p_emp, 'ok',
            13.74370 + (demo_rand(s || 'la') - 0.5) * 0.0009,
            100.54800 + (demo_rand(s || 'lo') - 0.5) * 0.0009,
            8 + floor(demo_rand(s || 'ac') * 28)::int,
            'อาคารสำนักงานตัวอย่าง (DEMO) ถนนเพลินจิต แขวงลุมพินี เขตปทุมวัน กรุงเทพมหานคร',
            p_ts)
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
  lt text; lf date; lto date; k int; used int; quota int; why text;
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
        p_in := s_ts + make_interval(mins => inm);
        if p_now < p_in or p_in > e_ts then continue; end if;
        insert into attendance(emp,work_date,shift_id,check_in,late_min,late_flag,is_cover,demo)
        values (w, d, sh.id, p_in, greatest(0,inm), inm > st.late_after, ov.work_date is not null, true)
        on conflict do nothing returning * into a;
        if a.id is null then continue; end if;
        n := n + 1;
        perform demo_loc(a.id, w, 'in', p_in, seed);
        if a.late_flag then
          perform demo_note(array[w],'เข้างานสาย',e.name||' เข้างานสาย '||a.late_min||' นาที (กะ '||to_char(sh.start_time,'HH24.MI')||' · '||to_char(d,'DD/MM')||')','warn');
        end if;
      end if;
      if a.demo and a.check_out is null then
        r := demo_rand(seed || 'out');
        if r < 0.01 then continue; end if; -- ลืมออกงาน (น้อยมาก ~1%)
        if r < 0.12 then outm := -(5 + floor(demo_rand(seed || 'O') * 55)::int); -- ออกก่อน
        else outm := floor(demo_rand(seed || 'P') * 20)::int;                     -- ออกตรงเวลา/เลยนิดหน่อย
        end if;
        p_out := e_ts + make_interval(mins => outm);
        if p_now < p_out then continue; end if;
        update attendance set check_out = p_out, early_min = greatest(0,-outm), early_flag = outm < 0 where id = a.id;
        n := n + 1;
        perform demo_loc(a.id, w, 'out', p_out, seed);
        if outm < 0 then
          perform demo_note(array[w],'ออกงานก่อนเวลา',e.name||' ออกงานก่อนเวลา '||(-outm)||' นาที ('||to_char(d,'DD/MM')||')','warn');
        end if;
      end if;
    end loop;
  end loop;

  if today <= st.demo_to and (p_now at time zone 'Asia/Bangkok')::time >= time '06:00' then
    for e in select * from profiles where active and role = 'staff' and team in ('A','B') and shift_id is not null order by id loop
      if exists(select 1 from leaves where emp = e.id and demo and (created_at at time zone 'Asia/Bangkok')::date = today) then continue; end if;
      r := demo_rand(e.id::text || today::text || 'leave');
      if r < 0.015 then
        lt := 'sick'; lf := today; lto := today + floor(demo_rand(e.id::text || today::text || 'sd') * 2)::int;
        if not exists(select 1 from leave_slots(e.id, today, today) s where p_now < shift_start(s.work_date, s.shift_id)) then continue; end if;
        why := (array['มีไข้ ปวดหัว','ไข้หวัด','ท้องเสีย','ปวดท้อง ไปหาหมอ'])[1 + floor(demo_rand(e.id::text || today::text || 'sw') * 4)::int];
      elsif r < 0.045 then
        lt := 'vac'; lf := today + 3 + floor(demo_rand(e.id::text || today::text || 'vd') * 10)::int;
        lto := lf + floor(demo_rand(e.id::text || today::text || 'vl') * 2)::int;
        if lto > st.demo_to then continue; end if;
        why := (array['พักผ่อนกับครอบครัว','กลับบ้านต่างจังหวัด','ไปเที่ยว','ธุระส่วนตัวกับครอบครัว'])[1 + floor(demo_rand(e.id::text || today::text || 'vw') * 4)::int];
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
      insert into leaves(emp,type,from_date,to_date,days,reason,demo,created_at) values (e.id,lt,lf,lto,k,why,true,p_now);
      perform demo_note('{}', 'คำขอลาใหม่', e.name||' ขอลา รออนุมัติ ('||k||' วัน)', '');
      n := n + 1;
    end loop;
  end if;
  return n;
end $function$;

-- เติมตำแหน่งให้บันทึก DEMO ที่มีอยู่แล้ว (เฉพาะแถว demo=true)
select public.demo_loc(a.id, a.emp, 'in', a.check_in, a.emp::text || a.work_date::text || a.shift_id)
  from public.attendance a where a.demo;
select public.demo_loc(a.id, a.emp, 'out', a.check_out, a.emp::text || a.work_date::text || a.shift_id)
  from public.attendance a where a.demo and a.check_out is not null;
