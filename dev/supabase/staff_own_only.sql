-- 3 ธ.ค. 2569: พนักงานเห็นเฉพาะข้อมูลกะของตัวเอง (ผู้ดูแลเห็นทุกคนเหมือนเดิม)
-- migration: staff_own_only
--  attendance: เดิมทุกคนอ่านได้หมด → อ่านได้เฉพาะของตัวเอง (ผู้ดูแลอ่านได้ทั้งหมด)
--  overrides (หยุด/ทำแทน/สลับ/ฉุกเฉิน): เดิมทุกคนอ่านได้หมด → อ่านได้เฉพาะแถวที่ตัวเองเป็นผู้ทำแทน หรือเป็นเจ้าของกะนั้น
--  การลงเวลา/อนุมัติลา ใช้ฟังก์ชัน SECURITY DEFINER อยู่แล้ว ไม่กระทบ
drop policy if exists attendance_read on public.attendance;
create policy attendance_read on public.attendance for select using (emp = auth.uid() or is_admin());

drop policy if exists overrides_read on public.overrides;
create policy overrides_read on public.overrides for select using (is_admin() or cover = auth.uid() or regular_of(work_date, shift_id) = auth.uid());

-- ผู้ดูแลเลือกได้ว่าพนักงานจะเห็นชื่อผู้ทำแทนในวันที่ตัวเองหยุดหรือไม่ (ค่าเริ่มต้น: เห็น)
alter table public.settings add column if not exists show_cover boolean not null default true;
drop function if exists public.admin_set_profile_perms(boolean, boolean);
create or replace function public.admin_set_profile_perms(p_avatar boolean, p_name boolean, p_cover boolean default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'เฉพาะผู้ดูแลระบบ'; end if;
  update settings set allow_avatar = coalesce(p_avatar, allow_avatar), allow_name = coalesce(p_name, allow_name), show_cover = coalesce(p_cover, show_cover) where id = 1;
end $$;
revoke execute on function public.admin_set_profile_perms(boolean,boolean,boolean) from public, anon;
grant execute on function public.admin_set_profile_perms(boolean,boolean,boolean) to authenticated;
