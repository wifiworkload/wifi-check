-- 5 ธ.ค. 2569: migration demo_nocover_push
--  1) "ไม่มีคนทำแทน": อนุมัติลา / แก้กะ เลือกให้หยุดโดยไม่มีผู้ทำแทนได้ (overrides.cover = null)
--  2) Mode DEMO: ระบบลงเวลาแทนพนักงานประจำกะ (ทีม A/B) ตามกะจริง มีสาย/ออกก่อน/ลา บ้าง
--     ทำงานทุก 5 นาทีด้วย pg_cron · เปิด-ปิด + ช่วงวันที่ ที่ Admin tool › ทดสอบ · ข้อมูลติดธง demo ลบทิ้งได้
--  3) Web Push: เก็บการสมัครรับแจ้งเตือนของแต่ละเครื่อง (push_subs) · แจ้งเตือนใหม่ → ทริกเกอร์เรียก Edge Function "push"

-- ---------- 1) ไม่มีคนทำแทน ----------
create or replace function public.approve_leave(p_id uuid, p_covers jsonb)
returns void language plpgsql security definer set search_path to 'public' as $function$
declare l public.leaves; e public.profiles; slot record; j jsonb; c uuid; lbl text;
begin
  if not is_admin() then raise exception 'เฉพาะผู้ดูแลระบบ'; end if;
  select * into l from leaves where id = p_id and status = 'pending';
  if l.id is null then raise exception 'ไม่พบคำขอที่รออนุมัติ'; end if;
  select * into e from profiles where id = l.emp;
  lbl := case l.type when 'vac' then 'ลาพักร้อน' when 'per' then 'ลากิจ' else 'ลาป่วย' end;
  for slot in select * from leave_slots(l.emp, l.from_date, l.to_date) loop
    j := null;
    select x into j from jsonb_array_elements(p_covers) x
     where (x->>'work_date')::date = slot.work_date and x->>'shift_id' = slot.shift_id limit 1;
    if j is null then raise exception 'เลือกผู้ทำแทนให้ครบทุกกะ'; end if;
    if coalesce(j->>'cover','') = '' then
      -- เลือก "ไม่มีคนทำแทน" ต้องส่ง none=true มาชัด ๆ (กันลืมเลือก)
      if not coalesce((j->>'none')::boolean, false) then raise exception 'เลือกผู้ทำแทนให้ครบทุกกะ'; end if;
      c := null;
    else
      c := (j->>'cover')::uuid;
      if c = l.emp then raise exception 'ผู้ทำแทนต้องไม่ใช่คนเดียวกับผู้ลา'; end if;
    end if;
    insert into overrides(work_date,shift_id,cover,note,kind,leave_id,set_by)
    values (slot.work_date,slot.shift_id,c,lbl,l.type,l.id,auth.uid())
    on conflict (work_date,shift_id) do update set cover=excluded.cover,note=excluded.note,kind=excluded.kind,leave_id=excluded.leave_id,set_by=excluded.set_by,set_at=now();
    if c is not null then
      perform notify_users(array[c],'มอบหมายให้ทำแทน','ทำแทน '||e.name||' วันที่ '||to_char(slot.work_date,'DD/MM'),'');
    end if;
  end loop;
  update leaves set status='approved', decided_by=auth.uid(), decided_at=now() where id = p_id;
  perform notify_users(array[l.emp],'อนุมัติการลา','ผู้ดูแลอนุมัติ'||lbl||' '||to_char(l.from_date,'DD/MM')||' – '||to_char(l.to_date,'DD/MM'),'');
end $function$;

-- แก้กะ: p_mode 'off' = หยุดโดยไม่มีผู้ทำแทน
create or replace function public.set_override_days(p_shift text, p_dates date[], p_mode text, p_other uuid, p_note text)
returns json language plpgsql security definer set search_path to 'public' as $function$
declare d date; reg uuid; oth text; sh shifts; nm_reg text; nm_oth text; done int := 0; skipped date[] := '{}'; regs uuid[] := '{}';
begin
  if not is_admin() then raise exception 'เฉพาะผู้ดูแลระบบ'; end if;
  if p_mode not in ('work','cover','swap','off') then raise exception 'คำสั่งไม่ถูกต้อง'; end if;
  select * into sh from shifts where id = p_shift;
  if sh.id is null or sh.id = 'A5' then raise exception 'ไม่พบกะนี้'; end if;
  if p_mode in ('cover','swap') and not exists(select 1 from profiles where id = p_other and active and (role = 'staff' or can_work)) then
    raise exception 'เลือกผู้ทำงานแทน';
  end if;
  select name into nm_oth from profiles where id = p_other;
  foreach d in array coalesce(p_dates, '{}') loop
    if not team_works(sh.team, d) then skipped := skipped || d; continue; end if;
    reg := regular_of(d, p_shift);
    if p_mode = 'work' then
      delete from overrides o where o.work_date = d and o.kind = 'swap' and o.cover = reg and o.shift_id <> p_shift;
      delete from overrides where work_date = d and shift_id = p_shift;
      done := done + 1; continue;
    end if;
    if p_mode = 'off' then
      if reg is null then skipped := skipped || d; continue; end if;
      insert into overrides(work_date,shift_id,cover,note,kind,set_by) values (d,p_shift,null,left(coalesce(p_note,''),80),'',auth.uid())
      on conflict (work_date,shift_id) do update set cover=null,note=excluded.note,kind='',leave_id=null,set_by=excluded.set_by,set_at=now();
      if not (reg = any(regs)) then regs := regs || reg; end if;
      done := done + 1; continue;
    end if;
    if reg is null or reg = p_other then skipped := skipped || d; continue; end if;
    if p_mode = 'cover' then
      insert into overrides(work_date,shift_id,cover,note,kind,set_by) values (d,p_shift,p_other,left(coalesce(p_note,''),80),'',auth.uid())
      on conflict (work_date,shift_id) do update set cover=excluded.cover,note=excluded.note,kind='',leave_id=null,set_by=excluded.set_by,set_at=now();
    else
      oth := shift_on(p_other, d);
      if oth is null or oth = p_shift or not exists(select 1 from shifts where id = oth and team_works(team, d)) then skipped := skipped || d; continue; end if;
      select name into nm_reg from profiles where id = reg;
      insert into overrides(work_date,shift_id,cover,note,kind,set_by) values (d,p_shift,p_other,left('สลับกะกับ '||nm_reg,80),'swap',auth.uid())
      on conflict (work_date,shift_id) do update set cover=excluded.cover,note=excluded.note,kind='swap',leave_id=null,set_by=excluded.set_by,set_at=now();
      insert into overrides(work_date,shift_id,cover,note,kind,set_by) values (d,oth,reg,left('สลับกะกับ '||nm_oth,80),'swap',auth.uid())
      on conflict (work_date,shift_id) do update set cover=excluded.cover,note=excluded.note,kind='swap',leave_id=null,set_by=excluded.set_by,set_at=now();
    end if;
    done := done + 1;
  end loop;
  if done > 0 and p_mode = 'off' and array_length(regs,1) > 0 then
    perform notify_users(regs, 'ให้หยุดงาน', 'ไม่มีผู้ทำแทน: '||done||' วัน (กะ '||to_char(sh.start_time,'HH24.MI')||')', '');
  elsif done > 0 and p_mode in ('cover','swap') then
    perform notify_users(array_remove(array[p_other, regular_of(p_dates[1], p_shift)], null),
      case when p_mode = 'swap' then 'สลับกะ' else 'มอบหมายให้ทำแทน' end,
      coalesce(nm_oth,'')||case when p_mode = 'swap' then ' สลับกะ ' else ' ทำแทน ' end||done||' วัน (กะ '||to_char(sh.start_time,'HH24.MI')||')', '');
  end if;
  return json_build_object('done', done, 'skipped', skipped);
end $function$;

-- ---------- 2) Mode DEMO ----------
alter table public.settings add column if not exists demo_on boolean not null default false;
alter table public.settings add column if not exists demo_from date;
alter table public.settings add column if not exists demo_to date;
alter table public.attendance add column if not exists demo boolean not null default false;
alter table public.leaves add column if not exists demo boolean not null default false;
alter table public.notifications add column if not exists demo boolean not null default false;

-- สุ่มแบบคงที่ (ค่าเดิมทุกครั้งสำหรับ seed เดิม) 0 ≤ x < 1
create or replace function public.demo_rand(p_seed text)
returns double precision language sql immutable set search_path to 'public' as $$
  select ('x'||substr(md5(p_seed),1,8))::bit(32)::bigint / 4294967296.0
$$;

create or replace function public.demo_note(p_to uuid[], p_title text, p_body text, p_kind text)
returns void language sql security definer set search_path to 'public' as $$
  insert into public.notifications(to_ids,title,body,kind,demo) values (coalesce(p_to,'{}'),p_title,p_body,coalesce(p_kind,''),true);
$$;

-- หนึ่งรอบ: ลงเวลาเข้า/ออกที่ถึงเวลาแล้ว + ยื่นลา (สุ่ม) · p_now ใช้ทดสอบย้อนเวลาได้
create or replace function public.demo_tick(p_now timestamptz default now())
returns int language plpgsql security definer set search_path to 'public' as $function$
declare
  st settings; today date := (p_now at time zone 'Asia/Bangkok')::date; d date; sh shifts; ov overrides;
  w uuid; e profiles; a attendance; seed text; r double precision; inm int; outm int;
  s_ts timestamptz; e_ts timestamptz; p_in timestamptz; p_out timestamptz; n int := 0;
  lt text; lf date; lto date; k int; used int; quota int; why text;
begin
  select * into st from settings where id = 1;
  if not coalesce(st.demo_on,false) or st.demo_from is null or st.demo_to is null then return 0; end if;
  if today < st.demo_from or today > st.demo_to + 1 then return 0; end if;

  -- ลงเวลา: กะของเมื่อวาน (ข้ามคืน) และวันนี้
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
        if outm < 0 then
          perform demo_note(array[w],'ออกงานก่อนเวลา',e.name||' ออกงานก่อนเวลา '||(-outm)||' นาที ('||to_char(d,'DD/MM')||')','warn');
        end if;
      end if;
    end loop;
  end loop;

  -- ยื่นลา (รอผู้ดูแลอนุมัติ): วันละครั้งต่อคน หลัง 06.00 · ลาป่วย ~1.5% · ลาพักร้อน ~3% ต่อคนต่อวัน
  if today <= st.demo_to and (p_now at time zone 'Asia/Bangkok')::time >= time '06:00' then
    for e in select * from profiles where active and role = 'staff' and team in ('A','B') and shift_id is not null order by id loop
      if exists(select 1 from leaves where emp = e.id and demo and (created_at at time zone 'Asia/Bangkok')::date = today) then continue; end if;
      r := demo_rand(e.id::text || today::text || 'leave');
      if r < 0.015 then
        lt := 'sick'; lf := today; lto := today + floor(demo_rand(e.id::text || today::text || 'sd') * 2)::int;
        -- ป่วยก่อนเข้ากะวันนี้เท่านั้น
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

create or replace function public.admin_set_demo(p_on boolean, p_from date, p_to date)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if not is_admin() then raise exception 'เฉพาะผู้ดูแลระบบ'; end if;
  if p_on and (p_from is null or p_to is null) then raise exception 'เลือกวันเริ่มและวันสิ้นสุด'; end if;
  if p_to < p_from then raise exception 'วันที่สิ้นสุดต้องไม่ก่อนวันที่เริ่ม'; end if;
  if p_to > p_from + 366 then raise exception 'ช่วง DEMO ได้ไม่เกิน 1 ปี'; end if;
  update settings set demo_on = p_on, demo_from = coalesce(p_from, demo_from), demo_to = coalesce(p_to, demo_to) where id = 1;
  if p_on then perform demo_tick(); end if; -- เริ่มทันที ไม่ต้องรอรอบ 5 นาที
end $$;

-- นับ / ล้างข้อมูล DEMO (dry = นับอย่างเดียว) · ไม่แตะข้อมูลจริง
create or replace function public.admin_demo_clear(p_dry boolean default true)
returns json language plpgsql security definer set search_path to 'public' as $$
declare na int; nl int; nn int; no int;
begin
  if not is_admin() then raise exception 'เฉพาะผู้ดูแลระบบ'; end if;
  select count(*) into na from attendance where demo;
  select count(*) into nl from leaves where demo;
  select count(*) into nn from notifications where demo;
  select count(*) into no from overrides where leave_id in (select id from leaves where demo);
  if not p_dry then
    delete from overrides where leave_id in (select id from leaves where demo);
    delete from attendance where demo;
    delete from leaves where demo;
    delete from notifications where demo;
  end if;
  return json_build_object('att', na, 'leave', nl, 'notif', nn, 'cover', no);
end $$;

revoke execute on function public.demo_tick(timestamptz) from public, anon, authenticated;
revoke execute on function public.demo_note(uuid[],text,text,text) from public, anon, authenticated;
revoke execute on function public.admin_set_demo(boolean,date,date) from public, anon;
revoke execute on function public.admin_demo_clear(boolean) from public, anon;
grant execute on function public.admin_set_demo(boolean,date,date) to authenticated;
grant execute on function public.admin_demo_clear(boolean) to authenticated;

create extension if not exists pg_cron;
select cron.unschedule(jobid) from cron.job where jobname = 'wifi-demo-tick';
select cron.schedule('wifi-demo-tick', '*/5 * * * *', 'select public.demo_tick()');

-- ---------- 3) Web Push ----------
create table if not exists public.push_subs (
  endpoint   text primary key check (char_length(endpoint) <= 1000),
  user_id    uuid not null references public.profiles(id) on delete cascade,
  p256dh     text not null check (char_length(p256dh) <= 200),
  auth       text not null check (char_length(auth) <= 100),
  created_at timestamptz not null default now()
);
alter table public.push_subs enable row level security; -- ไม่มี policy: เข้าถึงผ่านฟังก์ชันเท่านั้น
alter table public.notifications add column if not exists pushed boolean not null default false;

create or replace function public.set_push_sub(p_endpoint text, p_p256dh text, p_auth text, p_on boolean)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if auth.uid() is null then raise exception 'ยังไม่ได้เข้าสู่ระบบ'; end if;
  if coalesce(p_endpoint,'') !~ '^https://' then raise exception 'ข้อมูลการแจ้งเตือนไม่ถูกต้อง'; end if;
  if p_on then
    insert into push_subs(endpoint,user_id,p256dh,auth) values (p_endpoint, auth.uid(), p_p256dh, p_auth)
    on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, created_at = now();
  else
    delete from push_subs where endpoint = p_endpoint and user_id = auth.uid();
  end if;
end $$;
revoke execute on function public.set_push_sub(text,text,text,boolean) from public, anon;
grant execute on function public.set_push_sub(text,text,text,boolean) to authenticated;

-- Edge Function "push" เรียกฟังก์ชันนี้ (service_role) เพื่อจองแจ้งเตือน 1 รายการ (ส่งได้ครั้งเดียว ภายใน 10 นาที)
-- แล้วได้รายชื่อเครื่องที่ต้องส่ง + จำนวนที่ยังไม่อ่านของแต่ละคน (ตัวเลขบนไอคอน)
create or replace function public.push_claim(p_id uuid)
returns table(endpoint text, p256dh text, auth text, user_id uuid, title text, body text, unread int, badge boolean)
language plpgsql security definer set search_path to 'public' as $$
declare nt notifications;
begin
  update notifications set pushed = true where id = p_id and not pushed and ts > now() - interval '10 minutes' returning * into nt;
  if nt.id is null then return; end if;
  return query
  with who as (
    select p.id, p.role, p.prefs from profiles p
     where p.active and coalesce(p.notify, true)
       and (p.role = 'admin' or (p.id = any(nt.to_ids) and not nt.demo)) -- แจ้งเตือนจาก DEMO ส่งถึงผู้ดูแลเท่านั้น
  )
  select s.endpoint, s.p256dh, s.auth, s.user_id, nt.title, nt.body,
    (select count(*)::int from (select n.id from notifications n
       where (w.role = 'admin' or w.id = any(n.to_ids)) order by n.ts desc limit 200) v
      where not exists(select 1 from notification_reads r where r.notif_id = v.id and r.user_id = w.id)),
    coalesce((w.prefs->>'badge')::boolean, true)
  from who w join push_subs s on s.user_id = w.id;
end $$;
revoke execute on function public.push_claim(uuid) from public, anon, authenticated;
grant execute on function public.push_claim(uuid) to service_role;

create or replace function public.push_drop(p_endpoint text)
returns void language sql security definer set search_path to 'public' as $$ delete from public.push_subs where endpoint = p_endpoint $$;
revoke execute on function public.push_drop(text) from public, anon, authenticated;
grant execute on function public.push_drop(text) to service_role;

create extension if not exists pg_net;
create or replace function public.push_on_notify()
returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if exists(select 1 from push_subs) then
    perform net.http_post(
      url := 'https://hbobreapsefiudnlmtyu.supabase.co/functions/v1/push',
      body := jsonb_build_object('id', new.id),
      headers := '{"Content-Type":"application/json"}'::jsonb,
      timeout_milliseconds := 5000);
  end if;
  return null;
end $$;
drop trigger if exists push_on_notify on public.notifications;
create trigger push_on_notify after insert on public.notifications for each row execute function public.push_on_notify();
