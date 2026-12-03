-- 3 ธ.ค. 2569: พนักงานเห็นเฉพาะข้อมูลกะของตัวเอง (ผู้ดูแลเห็นทุกคนเหมือนเดิม)
-- migration: staff_own_only
--  attendance: เดิมทุกคนอ่านได้หมด → อ่านได้เฉพาะของตัวเอง (ผู้ดูแลอ่านได้ทั้งหมด)
--  overrides (หยุด/ทำแทน/สลับ/ฉุกเฉิน): เดิมทุกคนอ่านได้หมด → อ่านได้เฉพาะแถวที่ตัวเองเป็นผู้ทำแทน หรือเป็นเจ้าของกะนั้น
--  การลงเวลา/อนุมัติลา ใช้ฟังก์ชัน SECURITY DEFINER อยู่แล้ว ไม่กระทบ
drop policy if exists attendance_read on public.attendance;
create policy attendance_read on public.attendance for select using (emp = auth.uid() or is_admin());

drop policy if exists overrides_read on public.overrides;
create policy overrides_read on public.overrides for select using (is_admin() or cover = auth.uid() or regular_of(work_date, shift_id) = auth.uid());
