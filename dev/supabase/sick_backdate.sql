-- ลาป่วย (23 ธ.ค. 2569): ลาล่วงหน้าไม่ได้ · ลาวันนี้ หรือย้อนหลังได้ไม่เกิน 3 วัน (วันเริ่ม ≥ วันนี้−3, วันสิ้นสุด ≤ วันนี้)
-- สิทธิ์ลาป่วยต่อปียังเป็น 30 วัน (settings.q_sick) เหมือนเดิม

CREATE OR REPLACE FUNCTION public.request_leave(p_type text, p_from date, p_to date, p_reason text)
 RETURNS leaves
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare me public.profiles; n int; used int; quota int; rec public.leaves; today date := (now() at time zone 'Asia/Bangkok')::date;
begin
  select * into me from profiles where id = auth.uid() and active;
  if me.shift_id is null then raise exception 'บัญชีนี้ไม่มีกะประจำ'; end if;
  if p_type not in ('vac','per','sick') then raise exception 'ประเภทการลาไม่ถูกต้อง'; end if;
  if p_to < p_from then raise exception 'วันที่สิ้นสุดต้องไม่ก่อนวันที่เริ่ม'; end if;
  if p_type = 'sick' then
    if p_to > today then raise exception 'ลาป่วยลาล่วงหน้าไม่ได้ (ลาได้ถึงวันนี้)'; end if;
    if p_from < today - 3 then raise exception 'ลาป่วยย้อนหลังได้ไม่เกิน 3 วัน'; end if;
  elsif p_from < today then
    raise exception 'เลือกวันที่ตั้งแต่วันนี้เป็นต้นไป';
  end if;
  if p_to > p_from + 60 then raise exception 'ลาได้ครั้งละไม่เกิน 60 วัน'; end if;
  select count(*) into n from leave_slots(me.id, p_from, p_to);
  if n = 0 then raise exception 'ช่วงนี้ไม่มีกะของคุณ ไม่ต้องยื่นลา'; end if;
  if exists(select 1 from leaves where emp = me.id and status in ('pending','approved') and from_date <= p_to and to_date >= p_from) then
    raise exception 'มีคำขอลาที่ทับช่วงวันนี้อยู่แล้ว';
  end if;
  quota := leave_quota_of(me.id, extract(year from p_from)::int, p_type);
  select coalesce(sum(days),0) into used from leaves
   where emp = me.id and type = p_type and status in ('pending','approved') and extract(year from from_date) = extract(year from p_from);
  if used + n > quota then raise exception 'เกินสิทธิ์คงเหลือ'; end if;
  insert into leaves(emp,type,from_date,to_date,days,reason) values (me.id,p_type,p_from,p_to,n,left(coalesce(p_reason,''),120)) returning * into rec;
  perform notify_users('{}', 'คำขอลาใหม่', me.name||' ขอลา รออนุมัติ ('||n||' วัน)', '');
  return rec;
end $function$;

-- demo_tick: ลาป่วยในโหมด DEMO ให้ตรงกฎใหม่ (ลาป่วยวันนี้ ไม่ลาล่วงหน้า) — แก้เฉพาะบรรทัดนี้ในนิยามปัจจุบัน
do $$
declare d text := pg_get_functiondef('public.demo_tick'::regproc);
  a text := 'lto := today + floor(demo_rand(e.id::text || today::text || ''sd'') * 3)::int; -- ลาป่วย 1–3 วัน (เหมือนของจริง)';
  b text := 'lto := today; -- ลาป่วยวันนี้ (ลาล่วงหน้าไม่ได้ เหมือนของจริง)';
begin
  if position(a in d) = 0 then raise exception 'demo_tick: ไม่เจอบรรทัดลาป่วยเดิม'; end if;
  execute replace(d, a, b);
end $$;
