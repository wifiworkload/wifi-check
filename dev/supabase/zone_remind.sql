-- เขตลงเวลา + แจ้งเตือนลงเวลาเข้า/ออกงาน (23 ธ.ค. 2569) — migration zone_remind
--
-- 1) เขตลงเวลา (บังคับตำแหน่ง)
--    settings.zone_on      เปิด/ปิด (ค่าตั้งต้น ปิด — เปิดเมื่อใส่สถานที่แล้ว)
--    settings.zone_places  สถานที่ [{name, lat, lng, r (รัศมี ม.), place (ชื่อจากแผนที่)}] ≤ 10 แห่ง
--    settings.zone_rules   กะที่ต้องอยู่ในเขต + วันในสัปดาห์ {"A1":[1..5],"A2":[1..5],"B1":[1,5]} (0 = อา. … 6 = ส.)
--    วันหยุดราชการ/นักขัตฤกษ์ (ตาราง holidays) ไม่บังคับ
--    กะที่ต้องอยู่ในเขต: ลงเวลาเข้าและออก ต้องส่งพิกัดมาด้วย และต้องอยู่ห่างสถานที่ใดสถานที่หนึ่ง ≤ รัศมี (+ ความคลาดเคลื่อน GPS ไม่เกิน 50 ม.)
--    check_in / check_out รับพิกัดเพิ่ม (ค่าตั้งต้น null — หน้าเว็บเก่ายังเรียกได้ แต่กะที่บังคับจะลงเวลาไม่ได้)
--    Mode DEMO: กะที่บังคับ ใส่ตำแหน่งจำลองในเขตเสมอ (demo_loc) — เหมือนของจริงที่ลงนอกเขตไม่ได้
--
-- 2) แจ้งเตือนลงเวลา (ส่งเฉพาะพนักงานคนที่อยู่กะนั้น: กระดิ่ง + Web Push · ผู้ดูแลไม่ได้รับ)
--    settings.rem_in   เข้างาน: ตอนเปิดให้ลงเวลา (ก่อนเข้ากะ open_before นาที = 30) + เลยเวลาเข้างาน 15 นาทีแล้วยังไม่ลง
--    settings.rem_out  ออกงาน: ตอนถึงเวลาเลิกงาน + เลยเวลาเลิกงาน 15 นาทีแล้วยังไม่ลง
--    พนักงานปิดของตัวเองได้ (profiles.prefs.remind = false) · ลา/คนทำแทนที่เป็น Operation/ผู้ดูแล ไม่เตือน
--    ช่วง Mode DEMO: แจ้งเตือนเก็บเป็น demo=true → อยู่ในกระดิ่งอย่างเดียว ไม่เด้งที่มือถือ (push_claim)
--    pg_cron 'wifi-remind' ทุกนาทีเรียก remind_tick() · กันส่งซ้ำด้วยตาราง remind_log

alter table public.settings add column if not exists zone_on boolean not null default false;
alter table public.settings add column if not exists zone_places jsonb not null default '[]'::jsonb;
alter table public.settings add column if not exists zone_rules jsonb not null default '{"A1":[1,2,3,4,5],"A2":[1,2,3,4,5],"B1":[1,5]}'::jsonb;
alter table public.settings add column if not exists rem_in boolean not null default true;
alter table public.settings add column if not exists rem_out boolean not null default true;

-- ระยะทาง (เมตร) ระหว่าง 2 พิกัด
create or replace function public.geo_dist_m(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision)
returns double precision language sql immutable set search_path to 'public' as $$
  select 2 * 6371000 * asin(sqrt(power(sin(radians(lat2 - lat1) / 2), 2)
       + cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)))
$$;

-- กะนี้ของวันนี้ต้องอยู่ในเขตลงเวลาไหม
create or replace function public.zone_req(p_date date, p_shift text)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select coalesce(s.zone_on, false)
     and jsonb_array_length(coalesce(s.zone_places, '[]'::jsonb)) > 0
     and not exists (select 1 from holidays h where h.d = p_date)
     and coalesce(s.zone_rules -> p_shift, '[]'::jsonb) @> to_jsonb(extract(dow from p_date)::int)
  from settings s where s.id = 1
$$;

-- อยู่ในเขตไหม: null = อยู่ในเขต · ไม่งั้นคืนข้อความบอกเหตุผล
create or replace function public.zone_miss(p_lat double precision, p_lng double precision, p_acc integer)
returns text language plpgsql stable security definer set search_path to 'public' as $$
declare z jsonb; d double precision; best double precision; bn text;
begin
  if p_lat is null or p_lng is null then
    return 'กะนี้ต้องเปิดตำแหน่ง (GPS) และอยู่ในเขตลงเวลา จึงจะลงเวลาได้';
  end if;
  for z in select x from settings s, jsonb_array_elements(s.zone_places) x where s.id = 1 loop
    d := geo_dist_m(p_lat, p_lng, (z ->> 'lat')::double precision, (z ->> 'lng')::double precision);
    if d <= (z ->> 'r')::double precision + least(greatest(coalesce(p_acc, 0), 0), 50) then return null; end if;
    if best is null or d < best then best := d; bn := z ->> 'name'; end if;
  end loop;
  return 'อยู่นอกเขตลงเวลา (ห่างจาก ' || coalesce(bn, '-') || ' ประมาณ ' || round(coalesce(best, 0))::bigint || ' ม.)';
end $$;

-- ลงเวลาเข้างาน (เพิ่มพิกัด) — ต่อจากเวอร์ชันจริงล่าสุด
drop function if exists public.check_in(date, text);
create or replace function public.check_in(p_date date, p_shift text, p_lat double precision default null, p_lng double precision default null, p_acc integer default null)
 returns attendance
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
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

-- ลงเวลาออกงาน (เพิ่มพิกัด) — ต่อจากเวอร์ชันจริงล่าสุด
drop function if exists public.check_out(uuid);
create or replace function public.check_out(p_id uuid, p_lat double precision default null, p_lng double precision default null, p_acc integer default null)
 returns attendance
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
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
  if rec.early_flag then
    perform notify_users('{}','ออกงานก่อนเวลา',me.name||' ออกงานก่อนเวลา '||rec.early_min||' นาที ('||to_char(rec.work_date,'DD/MM')||')','warn');
  else
    -- แจ้งผู้ดูแลเท่านั้น (to_ids ว่าง)
    select start_time into sst from shifts where id = rec.shift_id;
    perform notify_users('{}','ลงเวลาออกงาน',me.name||' ออกงานเวลา '||to_char(t at time zone 'Asia/Bangkok','HH24.MI')||' · กะ '||to_char(sst,'HH24.MI')||' · '||to_char(rec.work_date,'DD/MM'),'');
  end if;
  return rec;
end $function$;

-- Mode DEMO: ตำแหน่งจำลอง · กะที่บังคับเขต → อยู่ในเขต (สถานที่แรก) เสมอ เหมือนของจริงที่ลงนอกเขตไม่ได้
create or replace function public.demo_loc(p_att uuid, p_emp uuid, p_kind text, p_ts timestamp with time zone, p_seed text)
 returns void
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare s text := p_seed || p_kind; g double precision := demo_rand(p_seed || p_kind || 'g');
  t timestamptz := p_ts + make_interval(secs => 2 + floor(demo_rand(p_seed || p_kind || 'lag') * 8)::int);
  a attendance; z jsonb; r double precision; la double precision;
begin
  select * into a from attendance where id = p_att;
  if a.id is not null and zone_req(a.work_date, a.shift_id) then
    select s2.zone_places -> 0 into z from settings s2 where s2.id = 1;
    r := least(coalesce((z ->> 'r')::double precision, 100), 300) * 0.5;   -- ห่างจากจุดกลางไม่เกินครึ่งรัศมี
    la := (z ->> 'lat')::double precision;
    insert into attendance_locations(att_id,kind,emp,status,lat,lng,acc,place,created_at)
    values (p_att, p_kind, p_emp, 'ok',
            la + (demo_rand(s || 'la') - 0.5) * 2 * r / 111320,
            (z ->> 'lng')::double precision + (demo_rand(s || 'lo') - 0.5) * 2 * r / (111320 * cos(radians(la))),
            8 + floor(demo_rand(s || 'ac') * 28)::int,
            left(coalesce(nullif(z ->> 'place', ''), z ->> 'name') || ' (DEMO)', 200),
            t)
    on conflict do nothing;
    return;
  end if;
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
end $function$;

-- ผู้ดูแลตั้งค่าเขตลงเวลา
create or replace function public.admin_set_zone(p_on boolean, p_places jsonb, p_rules jsonb)
returns void language plpgsql security definer set search_path to 'public' as $$
declare z jsonb; k text; v jsonb; d jsonb; out_p jsonb := '[]'::jsonb; out_r jsonb := '{}'::jsonb; nm text;
begin
  if not is_admin() then raise exception 'เฉพาะผู้ดูแลระบบ'; end if;
  if p_places is null or jsonb_typeof(p_places) <> 'array' or jsonb_array_length(p_places) > 10 then raise exception 'สถานที่ไม่ถูกต้อง (ไม่เกิน 10 แห่ง)'; end if;
  for z in select * from jsonb_array_elements(p_places) loop
    nm := btrim(coalesce(z ->> 'name', ''));
    if nm = '' then raise exception 'ใส่ชื่อสถานที่'; end if;
    if jsonb_typeof(z -> 'lat') <> 'number' or jsonb_typeof(z -> 'lng') <> 'number'
       or abs((z ->> 'lat')::numeric) > 90 or abs((z ->> 'lng')::numeric) > 180 then
      raise exception 'พิกัดของ % ไม่ถูกต้อง', nm;
    end if;
    if jsonb_typeof(z -> 'r') <> 'number' or (z ->> 'r')::numeric < 20 or (z ->> 'r')::numeric > 5000 then
      raise exception 'รัศมีของ % ต้องอยู่ระหว่าง 20–5000 ม.', nm;
    end if;
    out_p := out_p || jsonb_build_object('name', left(nm, 60), 'lat', round((z ->> 'lat')::numeric, 6), 'lng', round((z ->> 'lng')::numeric, 6),
                                         'r', round((z ->> 'r')::numeric), 'place', left(coalesce(z ->> 'place', ''), 200));
  end loop;
  if coalesce(p_on, false) and jsonb_array_length(out_p) = 0 then raise exception 'เพิ่มสถานที่อย่างน้อย 1 แห่งก่อนเปิดใช้'; end if;
  if p_rules is null or jsonb_typeof(p_rules) <> 'object' then raise exception 'กะที่บังคับไม่ถูกต้อง'; end if;
  for k, v in select * from jsonb_each(p_rules) loop
    if not exists(select 1 from shifts where id = k) or jsonb_typeof(v) <> 'array' then raise exception 'กะที่บังคับไม่ถูกต้อง'; end if;
    for d in select * from jsonb_array_elements(v) loop
      if jsonb_typeof(d) <> 'number' or d::text not in ('0','1','2','3','4','5','6') then raise exception 'วันที่บังคับไม่ถูกต้อง'; end if;
    end loop;
    if jsonb_array_length(v) > 0 then
      out_r := out_r || jsonb_build_object(k, (select jsonb_agg(distinct x::int order by x::int) from jsonb_array_elements_text(v) x));
    end if;
  end loop;
  update settings set zone_on = coalesce(p_on, false), zone_places = out_p, zone_rules = out_r where id = 1;
end $$;

-- ผู้ดูแลเปิด/ปิดแจ้งเตือนลงเวลา
create or replace function public.admin_set_remind(p_in boolean, p_out boolean)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if not is_admin() then raise exception 'เฉพาะผู้ดูแลระบบ'; end if;
  update settings set rem_in = coalesce(p_in, false), rem_out = coalesce(p_out, false) where id = 1;
end $$;

-- กันส่งซ้ำ (ใช้ภายในเท่านั้น: เปิด RLS ไม่มี policy)
create table if not exists public.remind_log(
  work_date date not null, shift_id text not null, kind text not null, emp uuid,
  sent_at timestamptz not null default now(),
  primary key (work_date, shift_id, kind));
alter table public.remind_log enable row level security;

-- pg_cron ทุกนาที: ส่งแจ้งเตือนลงเวลาถึงพนักงานคนที่อยู่กะ
create or replace function public.remind_tick(p_now timestamptz default now())
returns integer language plpgsql security definer set search_path to 'public' as $$
declare
  st settings; today date := (p_now at time zone 'Asia/Bangkok')::date; d date; sh shifts; ov overrides;
  w uuid; e profiles; a attendance; s_ts timestamptz; e_ts timestamptz; t_at timestamptz; k text;
  n int := 0; demo boolean; hm text; tt text; bd text;
begin
  select * into st from settings where id = 1;
  if not (coalesce(st.rem_in, false) or coalesce(st.rem_out, false)) then return 0; end if;
  demo := coalesce(st.demo_on, false) and st.demo_from is not null and st.demo_to is not null and today between st.demo_from and st.demo_to;
  delete from remind_log where work_date < today - 7;
  for d in select x::date from generate_series(today - 1, today, interval '1 day') x loop
    for sh in select * from shifts order by id loop
      s_ts := shift_start(d, sh.id); e_ts := shift_end(d, sh.id);
      if p_now < s_ts - make_interval(mins => st.open_before) or p_now > e_ts + interval '26 minutes' then continue; end if;
      if not team_works(sh.team, d) then continue; end if;
      ov := null;
      select * into ov from overrides where work_date = d and shift_id = sh.id;
      if ov.work_date is not null then w := ov.cover; else w := regular_of(d, sh.id); end if;
      if w is null then continue; end if;
      e := null;
      select * into e from profiles where id = w and active and role = 'staff' and team in ('A','B');
      if e.id is null then continue; end if;                                  -- Operation / ผู้ดูแล ที่มาทำแทน: ไม่ต้องลงเวลา
      if coalesce(e.prefs ->> 'remind', 'true') = 'false' then continue; end if; -- พนักงานปิดเอง
      if exists(select 1 from leaves where emp = w and status = 'approved' and d between from_date and to_date) then continue; end if;
      a := null;
      select * into a from attendance where work_date = d and shift_id = sh.id;
      hm := to_char(sh.start_time, 'HH24.MI') || '–' || to_char(sh.end_time, 'HH24.MI');
      foreach k in array array['in1','in2','out1','out2'] loop
        t_at := case k when 'in1' then s_ts - make_interval(mins => st.open_before)
                       when 'in2' then s_ts + interval '15 minutes'
                       when 'out1' then e_ts
                       else e_ts + interval '15 minutes' end;
        if p_now < t_at or p_now > t_at + interval '10 minutes' then continue; end if;   -- ไม่ส่งย้อนหลัง
        if k like 'in%' and (not st.rem_in or a.id is not null) then continue; end if;
        if k like 'out%' and (not st.rem_out or a.id is null or a.check_out is not null) then continue; end if;
        insert into remind_log(work_date, shift_id, kind, emp) values (d, sh.id, k, w) on conflict do nothing;
        if not found then continue; end if;
        if k = 'in1' then tt := 'อย่าลืมลงเวลาเข้างาน'; bd := 'กะ ' || hm || ' เปิดให้ลงเวลาแล้ว · เข้างาน ' || to_char(sh.start_time, 'HH24.MI') || ' น.';
        elsif k = 'in2' then tt := 'ยังไม่ได้ลงเวลาเข้างาน'; bd := 'กะ ' || hm || ' เลยเวลาเข้างานมา 15 นาทีแล้ว';
        elsif k = 'out1' then tt := 'ถึงเวลาเลิกงาน'; bd := 'กะ ' || hm || ' · อย่าลืมลงเวลาออกงาน';
        else tt := 'ยังไม่ได้ลงเวลาออกงาน'; bd := 'กะ ' || hm || ' เลยเวลาเลิกงานมา 15 นาทีแล้ว';
        end if;
        insert into notifications(to_ids, title, body, kind, demo) values (array[w], tt, bd, 'remind', demo);
        n := n + 1;
      end loop;
    end loop;
  end loop;
  return n;
end $$;

-- Web Push: แจ้งเตือนลงเวลา (kind = 'remind') ส่งเฉพาะคนที่ระบุ ไม่ส่งหาผู้ดูแลทุกคน · ตัวเลขยังไม่อ่านของผู้ดูแลไม่นับ remind
create or replace function public.push_claim(p_id uuid)
 returns table(endpoint text, p256dh text, auth text, user_id uuid, title text, body text, unread integer, badge boolean)
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare nt notifications;
begin
  update notifications set pushed = true where id = p_id and not pushed and ts > now() - interval '10 minutes' returning * into nt;
  if nt.id is null then return; end if;
  return query
  with who as (
    select p.id, p.role, p.prefs from profiles p
     where p.active and coalesce(p.notify, true)
       and ((p.role = 'admin' and nt.kind <> 'remind') or (p.id = any(nt.to_ids) and not nt.demo))
  )
  select s.endpoint, s.p256dh, s.auth, s.user_id, nt.title, nt.body,
    (select count(*)::int from (select n.id from notifications n
       where ((w.role = 'admin' and n.kind <> 'remind') or w.id = any(n.to_ids)) order by n.ts desc limit 200) v
      where not exists(select 1 from notification_reads r where r.notif_id = v.id and r.user_id = w.id)),
    coalesce((w.prefs->>'badge')::boolean, true)
  from who w join push_subs s on s.user_id = w.id;
end $function$;

-- ผู้ดูแลไม่เห็นแจ้งเตือนลงเวลาของพนักงาน (กระดิ่งผู้ดูแลจะได้ไม่รก) · พนักงานเห็นของตัวเองเหมือนเดิม
drop policy if exists notifications_read on public.notifications;
create policy notifications_read on public.notifications for select to authenticated
  using ((is_admin() and kind <> 'remind') or (auth.uid() = any (to_ids)));

-- สิทธิ์
revoke execute on function public.check_in(date, text, double precision, double precision, integer) from public, anon;
grant execute on function public.check_in(date, text, double precision, double precision, integer) to authenticated;
revoke execute on function public.check_out(uuid, double precision, double precision, integer) from public, anon;
grant execute on function public.check_out(uuid, double precision, double precision, integer) to authenticated;
revoke execute on function public.admin_set_zone(boolean, jsonb, jsonb) from public, anon;
grant execute on function public.admin_set_zone(boolean, jsonb, jsonb) to authenticated;
revoke execute on function public.admin_set_remind(boolean, boolean) from public, anon;
grant execute on function public.admin_set_remind(boolean, boolean) to authenticated;
revoke execute on function public.zone_req(date, text) from public, anon, authenticated;
revoke execute on function public.zone_miss(double precision, double precision, integer) from public, anon, authenticated;
revoke execute on function public.remind_tick(timestamptz) from public, anon, authenticated;
revoke execute on function public.demo_loc(uuid, uuid, text, timestamptz, text) from public, anon, authenticated;
revoke execute on function public.push_claim(uuid) from public, anon, authenticated;

-- ตั้งเวลา: ทุกนาที
select cron.schedule('wifi-remind', '* * * * *', 'select public.remind_tick()');
