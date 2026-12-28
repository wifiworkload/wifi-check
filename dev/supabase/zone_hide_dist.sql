-- 28 ธ.ค. 2569: พนักงานไม่เห็นระยะห่าง/รัศมีของเขตลงเวลา — ข้อความบอกแค่ชื่อสถานที่
create or replace function public.zone_miss(p_lat double precision, p_lng double precision, p_acc integer)
 returns text language plpgsql stable security definer set search_path to 'public' as $function$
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
  return 'อยู่นอกเขตลงเวลา ต้องอยู่ที่ ' || coalesce(bn, '-') || ' จึงจะลงเวลาได้';
end $function$;
