-- migration: staff_theme_geo_perms
-- สวิตช์ของผู้ดูแล (หน้าโปรไฟล์ › สิทธิ์ของพนักงาน):
--   allow_theme  = พนักงานเลือกธีม White / Black / Liquid Glass / กำหนดสีเอง ได้ (ปิด = สลับได้แค่โหมดกลางวัน/กลางคืน) · ค่าตั้งต้น ปิด
--   geo_required = ต้องอนุญาตตำแหน่งก่อนลงเวลา (ปิด = ไม่ขอและไม่บันทึกตำแหน่ง) · ค่าตั้งต้น เปิด (เหมือนเดิม)
alter table public.settings add column if not exists allow_theme boolean not null default false;
alter table public.settings add column if not exists geo_required boolean not null default true;

drop function if exists public.admin_set_profile_perms(boolean, boolean, boolean);
CREATE OR REPLACE FUNCTION public.admin_set_profile_perms(p_avatar boolean default null, p_name boolean default null, p_cover boolean default null, p_theme boolean default null, p_geo boolean default null)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not is_admin() then raise exception 'เฉพาะผู้ดูแลระบบ'; end if;
  update settings set allow_avatar = coalesce(p_avatar, allow_avatar), allow_name = coalesce(p_name, allow_name), show_cover = coalesce(p_cover, show_cover),
    allow_theme = coalesce(p_theme, allow_theme), geo_required = coalesce(p_geo, geo_required) where id = 1;
end $function$;
revoke execute on function public.admin_set_profile_perms(boolean, boolean, boolean, boolean, boolean) from public, anon;
grant execute on function public.admin_set_profile_perms(boolean, boolean, boolean, boolean, boolean) to authenticated;
