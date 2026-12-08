-- สรุปการเข้างานประจำวัน (8 ธ.ค. 2569) — migration daily_summary
-- ทุกวันตามเวลาที่ตั้ง (ค่าตั้งต้น 09.00 น. — กะข้ามคืนของเมื่อวานจบครบ (ช้าสุด 08.30)) ส่งสรุป "เมื่อวาน" ใครตรงเวลา / มาสาย / ไม่ลงเวลา / ลา แยกทีม A / B
-- ส่งหาผู้ดูแลอย่างเดียว (notify_users to_ids ว่าง → push_claim ส่ง Web Push เฉพาะผู้ดูแล)
-- เปิด/ปิด + เวลา ตั้งที่ Admin tool (settings.sum_on / sum_time) · ส่งวันละครั้ง (settings.sum_sent = วันที่ส่งล่าสุด)
-- pg_cron 'wifi-daily-summary' ทุกนาทีเรียก summary_tick() (เช็กเวลาอย่างเดียว เบามาก)
-- หน้าเว็บผู้ดูแลเรียก daily_summary(วันที่) เพื่อแสดงหน้าต่างสรุป (วันละครั้ง) และเลื่อนดูวันก่อน ๆ ได้

alter table public.settings add column if not exists sum_on boolean not null default true;
alter table public.settings add column if not exists sum_time time not null default '09:00';
alter table public.settings add column if not exists sum_sent date;

-- ข้อมูลสรุปของวันหนึ่ง (ใช้ภายใน: cron + daily_summary)
-- กะของวันนั้น = ทำแทน (overrides) หรือคนประจำกะ (regular_of) แบบเดียวกับ demo_tick
-- Operation / ผู้ดูแล ที่มาทำแทน ไม่ต้องลงเวลา → ไม่นับ · ไม่มีคนทำแทน (cover ว่าง) → ไม่นับ
create or replace function public.summary_data(p_date date)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare
  st settings; sh shifts; ov overrides; w uuid; e profiles; a attendance; t text;
  rows jsonb; lv jsonb; res jsonb; works boolean; hname text; k text;
begin
  select * into st from settings where id = 1;
  res := jsonb_build_object('date', p_date, 'late_after', st.late_after);
  foreach t in array array['A','B'] loop
    works := team_works(t, p_date);
    hname := (select h.name from holidays h where h.d = p_date);
    rows := '[]'::jsonb;
    if works then
      for sh in select * from shifts where team = t order by start_time, id loop
        ov := null;
        select * into ov from overrides where work_date = p_date and shift_id = sh.id;
        if ov.work_date is not null then w := ov.cover; else w := regular_of(p_date, sh.id); end if;
        if w is null then continue; end if;
        e := null;
        select * into e from profiles where id = w and role = 'staff' and team in ('A','B');
        if e.id is null then continue; end if;
        a := null;
        select * into a from attendance where work_date = p_date and shift_id = sh.id;
        if a.id is not null then k := case when a.late_flag then 'late' else 'ok' end;
        elsif exists(select 1 from leaves where emp = w and status = 'approved' and p_date between from_date and to_date) then k := 'leave';
        else k := 'miss';
        end if;
        rows := rows || jsonb_build_object(
          'name', e.name, 'shift', sh.id, 'start', to_char(sh.start_time,'HH24.MI'), 'end', to_char(sh.end_time,'HH24.MI'),
          'k', k, 'cover', ov.work_date is not null,
          'late', case when a.late_flag then a.late_min else 0 end,
          'early', case when a.early_flag then a.early_min else 0 end,
          'cin', to_char(a.check_in at time zone 'Asia/Bangkok','HH24.MI'),
          'cout', to_char(a.check_out at time zone 'Asia/Bangkok','HH24.MI'),
          'noout', a.id is not null and a.check_out is null);
      end loop;
    end if;
    select coalesce(jsonb_agg(jsonb_build_object('name', p.name, 'type', l.type) order by p.sort_order, p.name), '[]'::jsonb) into lv
      from leaves l join profiles p on p.id = l.emp
     where l.status = 'approved' and p_date between l.from_date and l.to_date and p.team = t and p.role = 'staff';
    res := res || jsonb_build_object(t, jsonb_build_object('works', works, 'hol', hname, 'rows', rows, 'leave', lv));
  end loop;
  return res;
end $$;

-- ข้อความแจ้งเตือน (สั้น สำหรับกระดิ่ง + Web Push) · เก็บเป็นไทย แปลตอนแสดงด้วย __data__
create or replace function public.summary_text(j jsonb)
returns text language plpgsql immutable set search_path to 'public' as $$
declare t text; tm jsonb; parts text[]; out text[] := '{}'; ok int; lt text[]; ms text[]; lv text[];
begin
  foreach t in array array['A','B'] loop
    tm := j -> t;
    if not (tm ->> 'works')::boolean then
      out := out || ('ทีม ' || t || ' — วันหยุด');
      continue;
    end if;
    select count(*) filter (where r ->> 'k' = 'ok'),
           array_agg((r ->> 'name') || ' ' || (r ->> 'late') || ' นาที') filter (where r ->> 'k' = 'late'),
           array_agg(r ->> 'name') filter (where r ->> 'k' = 'miss')
      into ok, lt, ms from jsonb_array_elements(tm -> 'rows') r;
    select array_agg(x ->> 'name') into lv from jsonb_array_elements(tm -> 'leave') x;
    if jsonb_array_length(tm -> 'rows') = 0 and lv is null then
      out := out || ('ทีม ' || t || ' — ไม่มีกะ');
      continue;
    end if;
    parts := array['ตรงเวลา ' || ok];
    if lt is not null then parts := parts || ('มาสาย ' || cardinality(lt) || ' (' || array_to_string(lt, ', ') || ')'); end if;
    if ms is not null then parts := parts || ('ไม่ลงเวลา ' || cardinality(ms) || ' (' || array_to_string(ms, ', ') || ')'); end if;
    if lv is not null then parts := parts || ('ลางาน ' || cardinality(lv) || ' (' || array_to_string(lv, ', ') || ')'); end if;
    out := out || ('ทีม ' || t || ' — ' || array_to_string(parts, ' · '));
  end loop;
  return to_char((j ->> 'date')::date, 'DD/MM') || ' · ' || array_to_string(out, ' | ');
end $$;

-- หน้าเว็บผู้ดูแล: ขอดูสรุปของวันไหนก็ได้ (ย้อนหลังไม่เกิน 1 ปี · ไม่เกินวันนี้)
create or replace function public.daily_summary(p_date date)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare today date := (now() at time zone 'Asia/Bangkok')::date;
begin
  if not is_admin() then raise exception 'เฉพาะผู้ดูแลระบบ'; end if;
  if p_date is null or p_date > today or p_date < today - 366 then raise exception 'วันที่ไม่ถูกต้อง'; end if;
  return summary_data(p_date);
end $$;

-- ผู้ดูแลเปิด/ปิด + ตั้งเวลาส่ง
create or replace function public.admin_set_summary(p_on boolean, p_time time)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if not is_admin() then raise exception 'เฉพาะผู้ดูแลระบบ'; end if;
  if p_time is null then raise exception 'เลือกเวลาส่งสรุป'; end if;
  update settings set sum_on = coalesce(p_on, false), sum_time = date_trunc('minute', p_time)::time where id = 1;
end $$;

-- pg_cron ทุกนาที: ถึงเวลาแล้ว + วันนี้ยังไม่ส่ง → ส่งสรุปของเมื่อวานหาผู้ดูแล (กระดิ่ง + Web Push)
create or replace function public.summary_tick(p_now timestamptz default now())
returns boolean language plpgsql security definer set search_path to 'public' as $$
declare st settings; loc timestamp := p_now at time zone 'Asia/Bangkok'; j jsonb;
begin
  select * into st from settings where id = 1 for update;
  if not coalesce(st.sum_on, false) then return false; end if;
  if loc::time < st.sum_time then return false; end if;
  if st.sum_sent is not null and st.sum_sent >= loc::date then return false; end if;
  update settings set sum_sent = loc::date where id = 1;
  j := summary_data(loc::date - 1);
  perform notify_users('{}', 'สรุปการเข้างานเมื่อวาน', summary_text(j), 'sum');
  return true;
end $$;

-- ฟังก์ชันภายใน ไม่ให้เรียกจากหน้าเว็บ
revoke execute on function public.summary_data(date) from public, anon, authenticated;
revoke execute on function public.summary_text(jsonb) from public, anon, authenticated;
revoke execute on function public.summary_tick(timestamptz) from public, anon, authenticated;
revoke execute on function public.daily_summary(date) from public, anon;
revoke execute on function public.admin_set_summary(boolean, time) from public, anon;
grant execute on function public.daily_summary(date) to authenticated;
grant execute on function public.admin_set_summary(boolean, time) to authenticated;

-- ตั้งเวลา: ทุกนาที (ตัดสินใจส่งใน summary_tick)
select cron.schedule('wifi-daily-summary', '* * * * *', 'select public.summary_tick()');
