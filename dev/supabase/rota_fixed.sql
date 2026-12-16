-- migration: rota_fixed
-- ล็อกคนไว้กะเดิม (ไม่หมุน) ส่วนคนอื่นหมุนต่อ — เช่นคนใหม่ให้อยู่กะกลางวันไปก่อน
-- ทีม A: rota_periods.fixed = รายชื่อกะที่ล็อก (A1–A4) คนที่อยู่กะนั้นในสัปดาห์เริ่มจะอยู่กะนั้นตลอดช่วง
--        คนที่เหลือหมุนเฉพาะกะที่ไม่ล็อก ตามลำดับเดิม 10.00 → 18.00 → 23.30 → 08.30
-- ทีม B: rota_b.fixed = true → ไม่สลับกลางวัน/กลางคืน (b_day อยู่ 07.00–19.00 ตลอด, b_night อยู่ 19.00–07.00 ตลอด)
-- ยกเลิกล็อก = ตั้งการหมุนกะใหม่ (เริ่มสัปดาห์ที่ต้องการ) โดยไม่ติ๊กล็อก · สัปดาห์ก่อนหน้าไม่เปลี่ยน

alter table public.rota_periods add column if not exists fixed text[] not null default '{}';
alter table public.rota_b add column if not exists fixed boolean not null default false;

-- ตำแหน่งที่หมุนไปหลังผ่านไป k สัปดาห์ (ข้ามกะที่ล็อก) · dir = 1 (คน → กะ) / -1 (กะ → คน)
create or replace function public.rota_step(p_sh text[], p_fixed text[], p_i int, p_k int, p_dir int)
returns int language plpgsql immutable set search_path to 'public' as $function$
declare r int[] := '{}'; x int; m int; pos int;
begin
  if p_sh[p_i] = any(coalesce(p_fixed,'{}')) then return p_i; end if;
  for x in 1..cardinality(p_sh) loop
    if not (p_sh[x] = any(coalesce(p_fixed,'{}'))) then r := r || x; end if;
  end loop;
  m := cardinality(r);
  if m = 0 then return p_i; end if;
  pos := array_position(r, p_i);
  return r[((pos - 1 + p_dir * p_k) % m + m) % m + 1];
end $function$;

CREATE OR REPLACE FUNCTION public.regular_of(p_date date, p_shift text)
 RETURNS uuid
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r public.rota_periods; rb public.rota_b; j int; k int; n int; who uuid; c int; ids uuid[]; sh text[];
begin
  if p_shift = 'A5' then return null; end if;
  if p_shift in ('B1','B2') then
    rb := rota_b_at(p_date);
    if rb.start_date is not null and rb.active then
      c := case when rb.fixed then 0 else ((p_date - rb.start_date) / 14) % 2 end;
      who := case when (p_shift = 'B1') = (c = 0) then rb.b_day else rb.b_night end;
      return (select id from profiles where id = who and active and role = 'staff');
    end if;
    return (select id from profiles where shift_id = p_shift and active and role = 'staff' limit 1);
  end if;
  r := rota_at(p_date);
  if r.week_from is not null and r.active then
    n := r.cyc;
    ids := (array[r.a2, r.a3, r.a4, r.a1])[1:n];
    sh := (array['A2','A3','A4','A1'])[1:n];
    j := array_position(sh, p_shift);
    if j is not null then
      k := (date_trunc('week', p_date)::date - r.week_from) / 7;
      who := ids[rota_step(sh, r.fixed, j, k, -1)];
      return (select id from profiles where id = who and active and role = 'staff');
    end if;
    return (select id from profiles where shift_id = p_shift and active and role = 'staff' and not (id = any(array_remove(ids, null))) limit 1);
  end if;
  return (select id from profiles where shift_id = p_shift and active and role = 'staff' limit 1);
end $function$;

CREATE OR REPLACE FUNCTION public.shift_on(p_emp uuid, p_date date)
 RETURNS text
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r public.rota_periods; rb public.rota_b; p public.profiles; i int; k int; n int; sh text[]; ids uuid[]; c int;
begin
  select * into p from profiles where id = p_emp;
  if p.id is null then return null; end if;
  if p.shift_id in ('B1','B2') or p.team = 'B' then
    rb := rota_b_at(p_date);
    if rb.start_date is null or not rb.active then return p.shift_id; end if;
    c := case when rb.fixed then 0 else ((p_date - rb.start_date) / 14) % 2 end;
    if p_emp = rb.b_day then return case when c = 0 then 'B1' else 'B2' end; end if;
    if p_emp = rb.b_night then return case when c = 0 then 'B2' else 'B1' end; end if;
    return case when p.shift_id in ('B1','B2') then null else p.shift_id end;
  end if;
  r := rota_at(p_date);
  if r.week_from is null or not r.active then return p.shift_id; end if;
  n := r.cyc;
  sh := (array['A2','A3','A4','A1'])[1:n];
  ids := (array[r.a2, r.a3, r.a4, r.a1])[1:n];
  i := array_position(ids, p_emp);
  if i is null then
    return case when p.shift_id = any(sh) then null else p.shift_id end;
  end if;
  k := (date_trunc('week', p_date)::date - r.week_from) / 7;
  return sh[rota_step(sh, r.fixed, i, k, 1)];
end $function$;

drop function if exists public.set_rotation(date, uuid, uuid, uuid, uuid);
CREATE OR REPLACE FUNCTION public.set_rotation(p_week date, p_a2 uuid, p_a3 uuid, p_a4 uuid, p_a1 uuid, p_fixed text[] default '{}')
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare ids uuid[] := array_remove(array[p_a2,p_a3,p_a4,p_a1], null); x uuid; f text; fx text[] := coalesce(p_fixed,'{}');
  wk date := date_trunc('week', coalesce(p_week, (now() at time zone 'Asia/Bangkok')::date))::date;
begin
  if not is_admin() then raise exception 'เฉพาะผู้ดูแลระบบ'; end if;
  delete from rota_periods where week_from > wk;
  if p_week is null then
    insert into rota_periods(week_from,active,cyc,set_by) values (wk,false,4,auth.uid())
    on conflict (week_from) do update set active=false,a1=null,a2=null,a3=null,a4=null,fixed='{}',set_by=excluded.set_by,set_at=now();
    return;
  end if;
  if cardinality(ids) = 0 then raise exception 'เลือกอย่างน้อย 1 คน'; end if;
  if (select count(distinct v) from unnest(ids) v) <> cardinality(ids) then raise exception 'เลือกคนซ้ำกันไม่ได้'; end if;
  foreach x in array ids loop
    if not exists(select 1 from profiles where id = x and active and role = 'staff' and team = 'A') then
      raise exception 'ต้องเลือกพนักงานทีม A ที่ใช้งานอยู่';
    end if;
  end loop;
  foreach f in array fx loop
    if f not in ('A1','A2','A3','A4') then raise exception 'กะที่ล็อกไม่ถูกต้อง'; end if;
    if (case f when 'A2' then p_a2 when 'A3' then p_a3 when 'A4' then p_a4 else p_a1 end) is null then
      raise exception 'กะที่ล็อกต้องมีคนอยู่';
    end if;
  end loop;
  insert into rota_periods(week_from,active,cyc,a2,a3,a4,a1,fixed,set_by) values (wk,true,4,p_a2,p_a3,p_a4,p_a1,fx,auth.uid())
  on conflict (week_from) do update set active=true,cyc=4,a2=excluded.a2,a3=excluded.a3,a4=excluded.a4,a1=excluded.a1,fixed=excluded.fixed,set_by=excluded.set_by,set_at=now();
  perform notify_users(ids, 'ตารางหมุนกะ', 'ผู้ดูแลตั้งการหมุนกะทีม A เริ่มสัปดาห์ '||to_char(wk,'DD/MM'), '');
end $function$;

drop function if exists public.set_rotation_b(date, uuid, uuid);
CREATE OR REPLACE FUNCTION public.set_rotation_b(p_start date, p_day uuid, p_night uuid, p_fixed boolean default false)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare ids uuid[] := array_remove(array[p_day,p_night], null); x uuid;
begin
  if not is_admin() then raise exception 'เฉพาะผู้ดูแลระบบ'; end if;
  if p_start is null or extract(isodow from p_start) <> 5 then raise exception 'วันเริ่มรอบต้องเป็นวันศุกร์'; end if;
  delete from rota_b where start_date > p_start;
  if cardinality(ids) = 0 then
    insert into rota_b(start_date,active,set_by) values (p_start,false,auth.uid())
    on conflict (start_date) do update set active=false,b_day=null,b_night=null,fixed=false,set_by=excluded.set_by,set_at=now();
    return;
  end if;
  if p_day = p_night then raise exception 'เลือกคนซ้ำกันไม่ได้'; end if;
  foreach x in array ids loop
    if not exists(select 1 from profiles where id = x and active and role = 'staff' and team = 'B') then
      raise exception 'ต้องเลือกพนักงานทีม B ที่ใช้งานอยู่';
    end if;
  end loop;
  insert into rota_b(start_date,active,b_day,b_night,fixed,set_by) values (p_start,true,p_day,p_night,coalesce(p_fixed,false),auth.uid())
  on conflict (start_date) do update set active=true,b_day=excluded.b_day,b_night=excluded.b_night,fixed=excluded.fixed,set_by=excluded.set_by,set_at=now();
  perform notify_users(ids, 'ตารางกะทีม B', 'ผู้ดูแลตั้งรอบทำงานทีม B เริ่ม '||to_char(p_start,'DD/MM'), '');
end $function$;

revoke execute on function public.set_rotation(date, uuid, uuid, uuid, uuid, text[]) from public, anon;
grant execute on function public.set_rotation(date, uuid, uuid, uuid, uuid, text[]) to authenticated;
revoke execute on function public.set_rotation_b(date, uuid, uuid, boolean) from public, anon;
grant execute on function public.set_rotation_b(date, uuid, uuid, boolean) to authenticated;
revoke execute on function public.rota_step(text[], text[], int, int, int) from public, anon;
