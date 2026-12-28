-- 28 ธ.ค. 2569: ผู้ดูแลตั้งเวลาเตือนลงเวลาเองได้ (Admin tool › แจ้งเตือนลงเวลาเข้า-ออกงาน)
--   rem_in_before  เตือนก่อนเข้างาน N นาที (0 = ตรงเวลาเข้างาน · ไม่เกิน open_before เพราะยังลงเวลาไม่ได้) · null = เท่า open_before (แบบเดิม)
--   rem_in_after   เลยเวลาเข้างาน N นาทีแล้วยังไม่ลง (เดิม 15)
--   rem_out_before เตือนก่อนเลิกงาน N นาที (0 = ตรงเวลาเลิกงาน · เดิม 0)
--   rem_out_after  เลยเวลาเลิกงาน N นาทีแล้วยังไม่ออก (เดิม 15)
alter table public.settings add column if not exists rem_in_before integer;
alter table public.settings add column if not exists rem_in_after integer not null default 15;
alter table public.settings add column if not exists rem_out_before integer not null default 0;
alter table public.settings add column if not exists rem_out_after integer not null default 15;

drop function if exists public.admin_set_remind(boolean, boolean);
create or replace function public.admin_set_remind(p_in boolean, p_out boolean,
  p_in_before integer default null, p_in_after integer default null, p_out_before integer default null, p_out_after integer default null)
 returns void language plpgsql security definer set search_path to 'public' as $function$
declare ob int;
begin
  if not is_admin() then raise exception 'เฉพาะผู้ดูแลระบบ'; end if;
  select open_before into ob from settings where id = 1;
  if p_in_before is not null and (p_in_before < 0 or p_in_before > coalesce(ob, 30)) then
    raise exception 'เตือนก่อนเข้างานได้ 0–% นาที (เวลาที่เปิดให้ลงเวลา)', coalesce(ob, 30);
  end if;
  if p_in_after is not null and (p_in_after < 1 or p_in_after > 120) then raise exception 'เวลาเตือนหลังเข้างานต้องอยู่ระหว่าง 1–120 นาที'; end if;
  if p_out_before is not null and (p_out_before < 0 or p_out_before > 60) then raise exception 'เวลาเตือนก่อนเลิกงานต้องอยู่ระหว่าง 0–60 นาที'; end if;
  if p_out_after is not null and (p_out_after < 1 or p_out_after > 120) then raise exception 'เวลาเตือนหลังเลิกงานต้องอยู่ระหว่าง 1–120 นาที'; end if;
  update settings set rem_in = coalesce(p_in, false), rem_out = coalesce(p_out, false),
    rem_in_before = coalesce(p_in_before, rem_in_before), rem_in_after = coalesce(p_in_after, rem_in_after),
    rem_out_before = coalesce(p_out_before, rem_out_before), rem_out_after = coalesce(p_out_after, rem_out_after)
  where id = 1;
end $function$;
revoke all on function public.admin_set_remind(boolean, boolean, integer, integer, integer, integer) from public, anon;
grant execute on function public.admin_set_remind(boolean, boolean, integer, integer, integer, integer) to authenticated;

create or replace function public.remind_tick(p_now timestamp with time zone default now())
 returns integer language plpgsql security definer set search_path to 'public' as $function$
declare
  st settings; today date := (p_now at time zone 'Asia/Bangkok')::date; d date; sh shifts; ov overrides;
  w uuid; e profiles; a attendance; s_ts timestamptz; e_ts timestamptz; t_at timestamptz; k text;
  n int := 0; demo boolean; hm text; tt text; bd text; ib int; ia int; xb int; xa int;
begin
  select * into st from settings where id = 1;
  if not (coalesce(st.rem_in, false) or coalesce(st.rem_out, false)) then return 0; end if;
  ib := least(greatest(coalesce(st.rem_in_before, st.open_before), 0), st.open_before);
  ia := coalesce(st.rem_in_after, 15); xb := coalesce(st.rem_out_before, 0); xa := coalesce(st.rem_out_after, 15);
  demo := coalesce(st.demo_on, false) and st.demo_from is not null and st.demo_to is not null and today between st.demo_from and st.demo_to;
  delete from remind_log where work_date < today - 7;
  for d in select x::date from generate_series(today - 1, today, interval '1 day') x loop
    for sh in select * from shifts order by id loop
      s_ts := shift_start(d, sh.id); e_ts := shift_end(d, sh.id);
      if p_now < s_ts - make_interval(mins => st.open_before) or p_now > e_ts + make_interval(mins => xa + 11) then continue; end if;
      if not team_works(sh.team, d) then continue; end if;
      ov := null;
      select * into ov from overrides where work_date = d and shift_id = sh.id;
      if ov.work_date is not null then w := ov.cover; else w := regular_of(d, sh.id); end if;
      if w is null then continue; end if;
      e := null;
      select * into e from profiles where id = w and active and role = 'staff' and team in ('A','B');
      if e.id is null then continue; end if;
      if coalesce(e.prefs ->> 'remind', 'true') = 'false' then continue; end if;
      if exists(select 1 from leaves where emp = w and status = 'approved' and d between from_date and to_date) then continue; end if;
      a := null;
      select * into a from attendance where work_date = d and shift_id = sh.id;
      hm := to_char(shift_st(d, sh.id), 'HH24.MI') || '–' || to_char(shift_et(d, sh.id), 'HH24.MI');
      foreach k in array array['in1','in2','out1','out2'] loop
        t_at := case k when 'in1' then s_ts - make_interval(mins => ib)
                       when 'in2' then s_ts + make_interval(mins => ia)
                       when 'out1' then e_ts - make_interval(mins => xb)
                       else e_ts + make_interval(mins => xa) end;
        if p_now < t_at or p_now > t_at + interval '10 minutes' then continue; end if;
        if k like 'in%' and (not st.rem_in or a.id is not null) then continue; end if;
        if k like 'out%' and (not st.rem_out or a.id is null or a.check_out is not null) then continue; end if;
        insert into remind_log(work_date, shift_id, kind, emp) values (d, sh.id, k, w) on conflict do nothing;
        if not found then continue; end if;
        if k = 'in1' then tt := 'อย่าลืมลงเวลาเข้างาน'; bd := 'กะ ' || hm || ' เปิดให้ลงเวลาแล้ว · เข้างาน ' || to_char(shift_st(d, sh.id), 'HH24.MI') || ' น.';
        elsif k = 'in2' then tt := 'ยังไม่ได้ลงเวลาเข้างาน'; bd := 'กะ ' || hm || ' เลยเวลาเข้างานมา ' || ia || ' นาทีแล้ว';
        elsif k = 'out1' and xb > 0 then tt := 'ใกล้เวลาเลิกงาน'; bd := 'กะ ' || hm || ' · เลิกงาน ' || to_char(shift_et(d, sh.id), 'HH24.MI') || ' น. (อีก ' || xb || ' นาที) · อย่าลืมลงเวลาออกงาน';
        elsif k = 'out1' then tt := 'ถึงเวลาเลิกงาน'; bd := 'กะ ' || hm || ' · อย่าลืมลงเวลาออกงาน';
        else tt := 'ยังไม่ได้ลงเวลาออกงาน'; bd := 'กะ ' || hm || ' เลยเวลาเลิกงานมา ' || xa || ' นาทีแล้ว';
        end if;
        insert into notifications(to_ids, title, body, kind, demo) values (array[w], tt, bd, 'remind', demo);
        n := n + 1;
      end loop;
    end loop;
  end loop;
  return n;
end $function$;
