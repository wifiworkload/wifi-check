# WiFi-Check — คู่มือสำหรับ Claude

ระบบลงเวลาเข้า–ออกงาน ตารางกะ และคำขอลา ของทีม WiFi
เว็บจริง: https://wifiworkload.github.io/wifi-check/ (repo `wifiworkload/wifi-check` ย้ายจาก `Arnonyom/wifi-check` เมื่อ 23 พ.ย. 2569 · ลิงก์เดิมใช้ไม่ได้แล้ว) (GitHub Pages จาก branch `main` โฟลเดอร์ราก)
ฐานข้อมูล: Supabase project `hbobreapsefiudnlmtyu`

เจ้าของเป็นมือใหม่ **ตอบเป็นภาษาไทย** ใช้คำง่าย ๆ

## กติกาที่ต้องทำทุกครั้ง (สำคัญที่สุด)

1. **ห้ามแก้ของจริงก่อนได้รับอนุมัติ** ทั้งหน้าเว็บ ฐานข้อมูล และ Edge Function
2. **ทำหน้าตัวอย่างให้ดูทุกครั้ง** ใช้ไฟล์ `dev/preview_artifact.html` ที่ build สร้างให้ (ข้อมูลจำลอง ไม่แตะฐานข้อมูลจริง) แล้วเผยแพร่เป็นหน้าเว็บตัวอย่าง
3. **ขออนุมัติด้วยปุ่ม** (AskUserQuestion) เช่น "อนุมัติ deploy" / "ยังไม่ deploy / ขอแก้ก่อน" อย่าให้พิมพ์เอง
4. **ระวังไม่ให้โค้ดเดิมพัง** รันชุดทดสอบให้ผ่านก่อนขออนุมัติทุกครั้ง
5. ห้าม push ไฟล์ที่ไม่ได้ตั้งใจ และห้ามลบข้อมูลในฐานข้อมูลจริงโดยไม่ถาม

## โครงสร้าง

```
index.html, manifest.json, config.js, *.png   ← ตัวเว็บจริง (GitHub Pages เสิร์ฟไฟล์เหล่านี้)
favicon.png                                     ← ไอคอนแท็บเบราว์เซอร์ (โลโก้เดิมสีเขียว)
icon-*.png, apple-touch-icon.png                ← ไอคอนหน้าจอโฮมมือถือ (แบบที่ 30 "อาทิตย์ขึ้น" เขียวอมฟ้า+ทอง · dev/icons/gen_app.py + render_app.js → dev/icons/app/)
dev/                                            ← ต้นฉบับ + เครื่องมือ (ไม่กระทบเว็บ)
  app_src_before_detail.html   ต้นแบบแอป (เวอร์ชันข้อมูลในเครื่อง)
  patch_*.py                   แพตช์ทีละฟีเจอร์ ต่อกันเป็นลำดับ
  prod/*.js                    ชิ้นโค้ดที่ใช้ Supabase จริง (build_prod.py ประกอบเข้า)
  build_all.sh                 สร้าง dev/index.html + หน้าตัวอย่าง
  run_tests.sh                 ทดสอบอัตโนมัติด้วย Playwright + ข้อมูลจำลอง
  mock*.js                     Supabase จำลองสำหรับหน้าตัวอย่าง/ทดสอบ
  icons/gen.py, render.js      สร้างไอคอน (SVG → PNG)
  supabase/                    SQL ที่เคยใช้ + Edge Function admin-users
```

ลำดับ build: ดูใน `build_all.sh` (patch_detail → … → patch_order → patch_profile → … → patch_ui2 → patch_leaveq → patch_gear → patch_avatar → patch_stats → patch_fx → patch_r4 → patch_geotest → patch_mysched → patch_demo → patch_admgrid → patch_workhrs → patch_dsum → patch_rotafix → patch_homefit → patch_xlgrid → patch_zone → patch_shtime → patch_emg → build_prod → patch_skel → patch_sw → patch_bell → i18n → make_preview)
(`patch_detail.py` สร้าง `app_src.html` ใหม่จาก `app_src_before_detail.html` ทุกครั้ง)

## ขั้นตอนทำงาน

1. แก้ไฟล์ใน `dev/` เท่านั้น อย่าแก้ `index.html` ที่รากตรง ๆ
   - ฟีเจอร์ใหม่: เพิ่มไฟล์ `dev/prod/p_xxx.js` + `dev/patch_xxx.py` แล้วต่อท้ายใน `build_all.sh`
   - ใน patch ใช้ฟังก์ชัน `rep(a,b)` ที่ assert ว่าเจอข้อความเดิมพอดี จะได้รู้ทันทีถ้าโค้ดเปลี่ยน
2. `bash dev/build_all.sh` ถ้าไม่ได้แก้อะไร จะขึ้นว่า "ตรงกับเว็บจริงทุกไบต์"
3. `bash dev/run_tests.sh` ต้องผ่านทั้งหมด (เทสต์ที่ขึ้นกับวันเวลา เช่น `tsim` `tmob` `tconc` `trotafix` `tfix` ล็อกนาฬิกาด้วย `p.clock.install` แล้ว จึงต้องผ่านทุกวัน) และเขียนเทสต์ใหม่ให้ฟีเจอร์ใหม่
4. เผยแพร่ `dev/preview_artifact.html` เป็นหน้าตัวอย่าง แล้วขออนุมัติด้วยปุ่ม
   (ล็อกอินตัวอย่าง: admin / Admin@2026 · somchai / Temp1234! (บังคับตั้งรหัสใหม่) · malee / Temp1234! — เป็นข้อมูลจำลองเท่านั้น)
5. หลังได้รับอนุมัติ deploy ตามลำดับนี้:
   1. ฐานข้อมูล (ถ้ามี): Supabase `apply_migration` — **อ่านนิยามฟังก์ชันปัจจุบันจากฐานข้อมูลจริงก่อนแก้เสมอ** (`select pg_get_functiondef('public.ชื่อ'::regproc)`) เพราะไฟล์ใน `dev/supabase/` อาจไม่ใช่เวอร์ชันล่าสุด แล้วเก็บ SQL ใหม่ไว้ใน `dev/supabase/`
   2. Edge Function (ถ้ามี): `deploy_edge_function` ชื่อ `admin-users` (verify_jwt = false)
   3. หน้าเว็บ: `cp dev/index.html index.html` → commit → push `main`
6. ตรวจว่าใช้งานได้ บอกผลเจ้าของสั้น ๆ เป็นภาษาไทย

## ถ้าพัง — ย้อนกลับ

- branch `stable-2026-11-15` คือเวอร์ชันที่ใช้งานได้ดีล่าสุด (ห้ามลบ ห้าม push ทับ)
- ย้อนหน้าเว็บ: `git checkout origin/stable-2026-11-15 -- index.html` แล้ว commit + push (หรือ `git revert <commit>`)
- migration ในฐานข้อมูลย้อนเองไม่ได้ ต้องเขียน SQL แก้กลับ ดังนั้นทดสอบ SQL ให้ดีก่อน

## กฎของงาน (อย่าเปลี่ยนถ้าไม่ได้สั่ง)

- **ทีม A**: 4 คน 4 กะ หมุนทุกวันจันทร์ 10.00 → 18.00 → 23.30 → 08.30 → 10.00 (เริ่ม จ. 30 พ.ย. 2569: wave=10.00, Por=18.00, best=23.30, F=08.30) ทำงาน จ.–ศ.
  กะ 08.30 สลับเป็นกะเรียกฉุกเฉิน 19.00–04.00 (A5) รายวันได้ (call_flex)
  ประวัติการหมุนเก็บในตาราง `rota_periods` — `set_rotation` ไม่แก้ `profiles.shift_id`
  **กะฉุกเฉิน (เปลี่ยนเวลาชั่วคราว)** (`prod/p_emg.js`, `patch_emg.py`, SQL `dev/supabase/shift_emg.sql`): ตาราง `shift_day_times(work_date, shift_id, start_time, end_time)` · กะ 08.30 → 19.00–04.00 หรือ 21.00–06.00 · กะอื่น → 21.00–06.00 · คนเดิมอยู่กะเดิม เปลี่ยนแค่เวลาของวันนั้น · ตั้งเป็นช่วงวัน (วันนี้ได้ ≤ 62 วัน) เฉพาะ จ.–ศ. ที่ทีม A ทำงาน · กะที่ลงเวลาแล้วข้ามไม่เปลี่ยน · ไม่บังคับเขตลงเวลา (`zone_req`/`zoneReqD`) · `shift_st/shift_et` ดูตารางนี้ก่อน `shift_times` · `admin_set_shift_emg(from,to,{A1..A4:'19:00'|'21:00'|''})` คืน `{days,skipped}` / `admin_del_shift_emg(from,to)` แจ้งเตือนคนในกะ · เว็บ `emRow`, `shD(s,d)` ใช้เวลาฉุกเฉิน, `shD(s,d,true)` = เวลาปกติ (หัวตาราง/SHIFTS/Excel header) · ป้าย 🌙 ในตารางกะ (`emTag`) · การ์ดในการ์ดหมุนกะทีม A (`emgSection`) · กะ 19.00–04.00 แบบเรียกรายคน (A5, `call_flex`) ยังอยู่เหมือนเดิม · เทสต์ `temg`
  **ล็อกกะ** (`rota_periods.fixed` = กะที่ล็อก): คนที่อยู่กะที่ล็อกในสัปดาห์เริ่ม อยู่กะนั้นตลอดช่วง คนที่เหลือหมุนเฉพาะกะที่ไม่ล็อกตามลำดับเดิม (เช่นคนใหม่อยู่กะกลางวันก่อน) · เลิกล็อก = ตั้งการหมุนกะใหม่โดยไม่ติ๊ก
- **ทีม B**: 2 คนทำวันเดียวกัน ศ.–จ. (4 วัน) สลับ ศ.–อา. (3 วัน) กะ 07.00–19.00 / 19.00–07.00 สลับกลางวัน–กลางคืนทุก 2 สัปดาห์ (ตาราง `rota_b`) ผู้ดูแลเลือกคนเริ่มเองในหน้าตั้งค่า
  **ล็อกกะ** (`rota_b.fixed`): ไม่สลับกลางวัน–กลางคืน คน b_day อยู่กะกลางวันตลอด
  **เปลี่ยนเวลากะทีม B** (`prod/p_shtime.js`, `patch_shtime.py`, SQL `dev/supabase/shift_times.sql`): ตาราง `shift_times(shift_id, from_date, start_time, end_time)` มีผลตั้งแต่วันที่เลือก (พรุ่งนี้–1 ปี) วันก่อนหน้าใช้เวลาเดิมจากตาราง `shifts` · ฐานข้อมูล `shift_st/shift_et(วันที่,กะ)` → `shift_start/shift_end` (ทุกฟังก์ชันคิดสาย/ออกก่อน/เตือน/demo ใช้ตัวนี้) · ผู้ดูแลตั้งในการ์ดรอบทำงานทีม B (`shbSection`, `admin_set_shift_b`/`admin_del_shift_b` แจ้งเตือนพนักงานทีม B) · เว็บ `shD(s,วันที่)` + `startTs/endTs/shiftLabel(s,d)/crosses(s,d)` ใช้เวลาของวันนั้น · `SHIFTS[i].start/end` = เวลาวันนี้ (`shSync`, ค่าเดิมเก็บ `b0/b1`) · หัวตารางหลายวัน `shLblR` · mock `shT/st/du` · เทสต์ `tshiftb`
- รหัสผ่าน 8–72 ตัว อักษร ASCII ที่พิมพ์ได้
- เวลาเป็น Asia/Bangkok ปีแสดงเป็น พ.ศ.

## ข้อควรรู้ทางเทคนิค

- หน้าเว็บเป็นไฟล์เดียว vanilla JS ห่อใน IIFE (`'use strict'`) ตัวแปรไม่อยู่ใน global — เทสต์ต้องตรวจผ่าน DOM (หรือใช้ `preview_hook.html`)
- Supabase: RLS + ฟังก์ชัน SECURITY DEFINER, ผู้ใช้ล็อกอินด้วย `username@wifi-check.app`
- Excel: เขียน/อ่าน .xlsx เองใน `prod/p_xlsx.js` (ไม่ใช้ CDN)
- ภาษา ไทย/อังกฤษ: `dev/i18n.py` (รันหลัง build_prod) หุ้มข้อความไทยในโค้ดด้วย `_tx()` คำแปลอยู่ใน `dev/i18n_en.json`
  - **เพิ่มข้อความไทยใหม่ ต้องเพิ่มคำแปลใน `i18n_en.json`** ไม่งั้น build จะหยุดและบอกว่าขาดคำไหน (`python3 dev/i18n.py --list` ดูรายการ)
  - ข้อความที่เก็บลงฐานข้อมูล (notify, ข้อความจาก SQL) เก็บเป็นไทยเสมอ แล้วแปลตอนแสดงด้วย `_td()` ผ่าน `__data__` ใน i18n_en.json
  - เปลี่ยนภาษาทันทีไม่โหลดหน้าใหม่ · ค่าคงที่ที่แปลตอนเปิดแอป (TEAMS, DOW_TH, LEAVE_TH ฯลฯ) ถูกแปลใหม่ใน `relocalize()` ที่ i18n.py สร้างให้
  - เทสต์: `ten` (ไม่มีคำไทยหลงในโหมดอังกฤษ), `tlang` (สลับไป-กลับแล้วเหมือนเดิม)
- โปรไฟล์ = แท็บสุดท้ายของเมนูล่าง: ข้อมูลของฉัน (รูป · แก้ชื่อ) · ผู้ดูแล: รายชื่อผู้ดูแล + สวิตช์ "สิทธิ์ของพนักงาน" (แก้รูป/ชื่อเอง = `settings.allow_avatar/allow_name`) + การ์ดสีเข้ม **Admin tool** (= หน้าตั้งค่าระบบ) · เปลี่ยนรหัสผ่านอยู่ที่ฟันเฟือง
- รูปโปรไฟล์ (`prod/p_avatar.js`): ย่อในเครื่องเป็น JPEG 160×160 เก็บใน `profiles.avatar` (data URL ≤ 80 KB) ผ่าน `set_avatar` · แก้ชื่อเอง `set_my_name` · ผู้ดูแลเปลี่ยนรูปคนอื่นที่หน้าพนักงาน
- หน้าพนักงาน (ผู้ดูแล): การ์ดละทีม ข้างในเป็นรายชื่อ · กดชื่อ (`data-pr`) แล้วขยายเห็นปุ่ม แก้ไข/รีเซ็ตรหัสผ่าน/ลบ · ลาก ⠿ สลับลำดับ (`prod/p_plist.js`, `p_order.js`)
- ตำแหน่งตอนเข้า/ออกงาน (`prod/p_geo.js`): ต้องอนุญาตตำแหน่งจึงลงเวลาได้ · อ่านค่าไม่ได้ก็ลงได้ (ติดป้าย) · ชื่อสถานที่จาก OpenStreetMap · เก็บในตาราง `attendance_locations` — **บันทึกโดย `check_in`/`check_out` ตอนกด (`loc_put`, รับ `p_loc` = สถานะเมื่ออ่านพิกัดไม่ได้) ครั้งเดียว แก้ทีหลังไม่ได้** · `set_my_location` เติมได้แค่ชื่อสถานที่ครั้งเดียวภายใน 5 นาที (SQL `dev/supabase/loc_lock.sql`) · ผู้ดูแลเห็นป้าย ในเขต/นอกเขต ห่าง N จากพิกัด (`locZone`) · **เห็นเฉพาะผู้ดูแล** (RLS `is_admin()`, migration staff_no_location) พนักงานไม่เห็นตำแหน่งของตัวเองเลย: หน้าต่างยืนยันไม่มีบรรทัด "ตำแหน่ง" (`#mLocRow` ซ่อน, ไม่ใส่ข้อมูลลง DOM) ยกเว้นตอนไม่ได้อนุญาต (บอกวิธีเปิด) · `geoAdm()`/`geoRowOn()` ใน p_geo.js · สวิตช์ผู้ดูแล "ต้องอนุญาตตำแหน่งก่อนลงเวลา" (`settings.geo_required`, ค่าตั้งต้นเปิด) ปิด = ไม่ขอและไม่บันทึกตำแหน่ง (`geoReq()`) · ทั้ง 2 สวิตช์อยู่การ์ด "สิทธิ์ของพนักงาน" ผ่าน `admin_set_profile_perms(p_avatar,p_name,p_cover,p_theme,p_geo)` · หน้าตัวอย่างใช้ `window.__geoMock` · เทสต์ `tgeo`
- แถบด้านบน: ชื่อ → กระดิ่ง → ปุ่มฟันเฟือง (`data-act=theme`: สวิตช์ภาษา ธีม เปลี่ยนรหัสผ่าน ออกจากระบบ) · **ทุกการเปลี่ยนในฟันเฟืองต้องยืนยัน** (`.gask` → `gear-yes`/`gear-no`, `prod/p_gear.js`) ยกเว้นสวิตช์กลางวัน/กลางคืน (`.daysw`) และสวิตช์ภาษา (`lang-set`, i18n.py) เปลี่ยนทันที · ออกจากระบบ `logout-ask` → `logout`
- ธีม: สวิตช์โหมดกลางวัน ↔ กลางคืน (`.daysw` = light ↔ dark) + ปุ่ม White / Black / Liquid Glass / กำหนดสีเอง (`wc-custom` = `{c, base: light|dark|glass}` · แบบแก้วใช้ `data-theme=glass` + `data-cust` · `applyCustom`)
  - **พนักงานเลือกได้แค่กลางวัน/กลางคืน** เว้นแต่ผู้ดูแลเปิดสวิตช์ "อนุญาตให้เลือกธีมเอง" (`settings.allow_theme`, ค่าตั้งต้นปิด) · `themeLock`/`themeEff()`/`themeLockSync()` ใน `prod/p_gear.js` (Black/แก้ว/สีเองแสดงเป็นกลางคืน/กลางวัน แต่ prefs เดิมยังเก็บไว้) · เทสต์ `tperm2`
  - **ธีม + ภาษา จำแยกตามบัญชี**: ล็อกอินอยู่ → เก็บใน `profiles.prefs` (`{theme,glass,custom,lang}`) ผ่าน `set_my_prefs` (`prefSave`) · หน้าล็อกอิน/ยังไม่ล็อกอิน → ธีมของเครื่อง (localStorage) · `userThemeOn(e)` ตอนเข้า, `userThemeOff()` ตอนออก · แคชในเครื่อง `wc-u-<id>` + `wc-last-uid` กันกะพริบ · เทสต์ `tthemeu`
- **ถามยืนยันก่อนทุกปุ่ม ส่ง/อนุมัติ/บันทึก** (`prod/p_confirm.js` วางต้นสคริปต์ ดักแบบ capture ด้วย `CF_ACTS`, หน้าต่าง `#cfbox` ปุ่ม `[data-cf=yes|no]`) · ส่งคำขอลา/ลาแทน ตรวจข้อมูลก่อนแล้วค่อยถาม (`askConfirm`) · ปุ่มเพิ่มใหม่ที่บันทึกข้อมูล ต้องใส่ใน `CF_ACTS` · **สวิตช์เปิด/ปิด (toggle) ทุกตัวไม่ถามยืนยัน เปลี่ยน/บันทึกทันที** ทั้งผู้ดูแลและพนักงาน (กระดิ่ง, สิทธิ์ของพนักงาน, `.daysw`, สวิตช์ภาษา, `demo-sw`/`dsum-sw`/`zone-sw` = เรียก save ของการ์ดทันที ไม่ผ่าน CF · บันทึกไม่ได้ → สวิตช์กลับที่เดิม + แสดงข้อผิดพลาด, `rem-in-sw`/`rem-out-sw` การ์ดไม่มีปุ่มบันทึก) · ปุ่ม "บันทึก" ในการ์ดยังถามยืนยันเหมือนเดิม · เทสต์ที่กดปุ่มเหล่านี้ต้องกด `#cfbox [data-cf=yes]` ต่อ
- ลูกเล่น (`prod/p_fx.js`): KPI นับขึ้น + กราฟวิ่ง (`animMain` เฉพาะตอนเปิดหน้า/เปลี่ยนช่วง) · กระดิ่งขยับ (`bellRing`) · toast สำเร็จ `toast(t,b,'ok')` · ล็อกอินผิด สั่น+แดง (`loginShake`) · คำขอลามีขั้นตอน (`lvFlow`) · เทสต์ `tfx`
- วันลา (`prod/p_leaveq.js`, ตาราง `leave_quota` + `leave_quota_log`, ค่าตั้งต้น `settings.q_vac/q_per/q_sick`): สิทธิ์รายคนต่อปี `leave_quota_of` · ปรับ `admin_set_quota` (set/add) · ผู้ดูแลลาแทน `admin_request_leave` (ต้องมีเหตุผล, `leaves.by_admin`) · พักร้อน/ลากิจ เริ่มได้ตั้งแต่วันนี้ · ลาป่วย ลาล่วงหน้าไม่ได้ ลาวันนี้หรือย้อนหลังได้ไม่เกิน 3 วัน (ปุ่มวันเริ่ม `lv-sb` วันนี้…3 วันก่อน, ลาได้ถึงวันนี้, สิทธิ์ 30 วัน/ปี, SQL `dev/supabase/sick_backdate.sql`) · เลือกวันเริ่ม + จำนวนวัน · เมนูชื่อ "ลา" · รายงานมีการ์ดสิทธิ์คงเหลือ (`#lvBal`) · เทสต์ `tleave`
- **พนักงานเห็นเฉพาะกะของตัวเอง**: หน้าตารางกะของพนักงาน = "ตารางกะของฉัน" (`prod/p_mysched.js`, `viewMySched`, เดือน/สัปดาห์ · กดวันดูเวลาเข้า-ออกของตัวเอง) · ไปทำแทนคนอื่น = ไม่บอกชื่อ · วันที่ตัวเองหยุด = บอกชื่อผู้ทำแทน · ช่องเลือกเดือน (`#msMonth`, ±12 เดือน) · ฐานข้อมูล (migration staff_own_only): `attendance` อ่านได้เฉพาะของตัวเอง, `overrides` เฉพาะแถวที่ตัวเองเป็นผู้ทำแทนหรือเจ้าของกะ (`regular_of`) · ผู้ดูแลเห็นทั้งหมด · mock จำลองกฎเดียวกัน · เทสต์ `tmysched`
- รายงาน › สถิติ: เลือก "ดูของ" ทุกคน/คนเดียว (`dashEmp`) กราฟพฤติกรรมเป็นของคนนั้น กราฟเปรียบเทียบยังแสดงทุกคนแต่คนอื่นจาง · ช่วงเวลา 7/30/90/180 วัน/1 ปี/กำหนดเอง ≤ 366 วัน (`dashDays`, `dashTo`, `dashCustom`, `dsFrom/dsTo`) · เกิน 92 วันกราฟรายวันรวมเป็นรายสัปดาห์ (`weekly`) · ปกติโหลดข้อมูลย้อนหลัง 130 วัน ช่วงยาวโหลดเพิ่มเอง (`histDays`) · ตารางกะเปิดมาเป็นมุมมองเดือน
- **ส่งออกตารางกะแบบตาราง A/B/C/D** (`prod/p_xlgrid.js`, `patch_xlgrid.py`, ปุ่ม `xl-grid` ใน Admin tool › ส่งออกตารางกะ, ≤ 1 ปี): ไฟล์เดียว 2 ชีต Team A / Team B · ตัวอักษร A,B,C,D = ลำดับในหน้าพนักงาน (ไม่ฝังชื่อในโค้ด) · บนสุดเป็นสรุปการลารายคน แล้วแถวตัวอักษร=ชื่อ + หัวคอลัมน์ (ตรึงไว้) แถวละวัน · ส.–อา./ไม่มีกะ = เทา · วันหยุดราชการทีม A = ส้ม · ลา → Remark + ช่องลา · เขียน .xlsx มีสีผ่าน cell `{v,st}` ใน p_xlsx.js · เทสต์ `txlgrid`
- สำรองข้อมูลทั้งหมดเป็น Excel (`prod/p_r4.js`, การ์ด `bkCard` ใน Admin tool › นำเข้า/ส่งออก): ดึงทุกตารางแบบแบ่งหน้า (`range`) ชีตละหมวด ไม่รวม avatar/prefs · เทสต์ `tr4`
- ทดสอบตำแหน่ง (`prod/p_geotest.js`, การ์ด `geoTestCard` ใน Admin tool › ทดสอบ): สแกนแบบเดียวกับตอนลงเวลา แสดงสถานที่/พิกัด/ความแม่นยำ/สิทธิ์ ไม่บันทึก · เทสต์ `tgeot`
- แถบสีด้านบน (meta theme-color) ตามธีม `syncThemeColor()` · ป๊อปอัป Admin tool โฟกัสปุ่มปิด (ไม่เด้งแป้นพิมพ์บน iOS) + ยกพ้นแป้นพิมพ์ (`--kb` จาก visualViewport) · การ์ดแจ้งเตือนบนมือถือเอาออกจาก Admin tool แล้ว (ตั้งที่กระดิ่ง)
- วันหยุดราชการ (`prod/p_hol.js`, ตาราง `holidays`): ทีม A หยุด (`team_works` ในฐานข้อมูล + `teamWorksS` ในเว็บ) · ทีม B ทำตามรอบ · ผู้ดูแลเพิ่ม/ลบผ่าน `admin_set_holiday` · วันหยุดปี 2570 ใส่ตามปฏิทินทั่วไป รอตรวจกับประกาศ ครม.
- ล้างข้อมูลทดสอบ: `admin_clear_data(from,to,att,sched,notif,rota,dry)` — dry=true นับอย่างเดียว · ไม่แตะ profiles/settings/holidays
- หน้าตั้งค่าระบบ = **Admin tool** (`prod/p_acc.js`, CSS `patch_admgrid.py`): ปุ่มกรองหมวดแบบขึ้นบรรทัดใหม่ (ไม่มีแถบเลื่อนข้าง, `.settabs`) + ไอคอนกลมเป็นตาราง แบ่ง 3 กลุ่ม (`SET_SECS`: ตั้งค่างาน/ข้อมูล/ทดสอบ) ชื่อสั้นใน `SET_SHORT` · กดไอคอน (`button.stile[data-set-open]`) เปิด popup · การ์ดเพิ่มใหม่ต้องใส่ใน SET_META/SET_ORDER/SET_SHORT และ accIdOf
- **ชั่วโมงทำงาน = เฉพาะเวลาในกะ** (`workMs` ใน `prod/p_detail.js`, `patch_workhrs.py`): มาก่อน/ออกหลังไม่นับ · มาสาย/ออกก่อนหักออก · ใช้ทุกที่ (รายละเอียด รายงาน สถิติ ประวัติ Excel) · เทสต์ `thrs`
- **ไม่มีคนทำแทน**: ตัวเลือก `none` ตอนอนุมัติลา (`approve_leave` → `{none:true}` override cover = null) และใน slotEditor (`set_override_days` mode `off`)
- **คนทำแทนที่เป็น Operation/ผู้ดูแล ไม่ต้องลงเวลา**: `slotInfo` สถานะ `exempt` ป้าย "ไม่ต้องลงเวลา" ไม่นับขาด (ยังเป็น role user)
- **Mode DEMO** (`prod/p_demo.js`, การ์ด `demoCard` ใน Admin tool › ทดสอบ): `settings.demo_on/demo_from/demo_to` · pg_cron `wifi-demo-tick` ทุก 5 นาทีเรียก `demo_tick()` สุ่มลงเวลา (สาย/ออกก่อน/ลืมน้อยมาก) + ยื่นลา (รอ admin อนุมัติ) ให้ทีม A/B · ใส่ตำแหน่งจำลองด้วย `demo_loc` (อาคารสำนักงานตัวอย่าง (DEMO), ถนนเพลินจิต ±50 ม. · บันทึกหลังลงเวลา 2–9 วิ · ~2% unavailable ~1% timeout) · **demo ต้องเหมือนของจริง**: เวลามีวินาที, คิดสาย/ออกก่อนสูตรเดียวกับ `check_in`/`check_out`, ค้างออกงาน ≤12 ชม. เข้ากะถัดไปไม่ได้, ลาป่วยวันนี้/ลากิจ/พักร้อน — แก้ `check_in`/`check_out`/`request_leave` เมื่อไรต้องแก้ `demo_tick` ให้ตรงด้วย · แถวที่สร้างมี `demo=true` (attendance/leaves/notifications) · ล้างด้วย `admin_demo_clear(dry)` · เทสต์ `tdemo` · เปิดอยู่ 5–31 ธ.ค. 2569
- **แจ้งเตือนเข้า/ออกงานหาผู้ดูแล**: `check_in`/`check_out` ส่ง `notify_users('{}','ลงเวลาเข้างาน'|'ลงเวลาออกงาน', '<ชื่อ> เข้างานเวลา HH.MI · กะ HH.MI · DD/MM')` (to_ids ว่าง = เฉพาะผู้ดูแล + Web Push) ไม่ส่งหาพนักงานคนอื่น/ตัวเอง · ถ้าสาย/ออกก่อน ใช้แจ้ง "เข้างานสาย"/"ออกงานก่อนเวลา" แทน (ไม่ซ้ำ) ซึ่งก็ส่งหาผู้ดูแลอย่างเดียว (to_ids ว่าง) · demo_tick ส่งแบบเดียวกัน · mock จำลองด้วย · เทสต์ `tgeo`
- **แจ้งเตือนของเครื่อง (Web Push) + ตัวเลขบนไอคอน** (`prod/p_push.js`, `/sw.js` ที่ราก — deploy ต้อง copy `dev/sw.js` ด้วย): ตาราง `push_subs` (`set_push_sub`) · ทริกเกอร์ `push_on_notify` → Edge Function `push` (`dev/supabase/functions/push`, verify_jwt=false) → `push_claim` · กุญแจลับ `VAPID_PRIVATE` อยู่ใน Supabase › Edge Functions › Secrets (ห้ามใส่ในไฟล์) กุญแจสาธารณะอยู่ใน p_push.js + index.ts ต้องตรงกัน · สวิตช์ตัวเลขบนไอคอน = `prefs.badge` · iPhone ต้องเพิ่มไปหน้าจอโฮม (iOS 16.4+)
- **หน้าโครง (skeleton) ตอนเปิดแอป** (`dev/patch_skel.py` รันหลัง build_prod): สคริปต์เล็กใน `<head>` ใส่ธีมบัญชีล่าสุด + `data-skel` = admin/staff/login (จำใน `wc-skel` ตอน enter) · โครง 3 แบบอยู่ใน `#top`/`#main` ของ HTML แสดงทันทีก่อนโหลดสคริปต์ · บูตมี session → คงโครงจนโหลดข้อมูลเสร็จ (ไม่แวบหน้าล็อกอิน) · `skelShow()` ใน boot.js ใช้ตอนล็อกอินด้วย · หน้าโลโก้ของ Android (splash จาก manifest) เอาออกไม่ได้ แต่หายทันทีที่หน้าเว็บวาด · เทสต์ `tskel`
- **แคชหน้าแอปในเครื่อง** (`dev/sw.js` + `prod/p_sw.js`, `patch_sw.py` รันหลัง patch_skel): service worker ลงทะเบียนให้ทุกคนตอนเปิดแอป · หน้าแรก (`./`, `index.html`) + `config.js` ใช้สำเนาในเครื่องก่อน แล้วโหลดใหม่เบื้องหลัง (cache `wc-shell-v1`) → หน้าโลโก้ Android สั้นลง · หน้าบนเซิร์ฟเวอร์เปลี่ยน → แถบ `#swbar` "มีเวอร์ชันใหม่ · แตะเพื่อโหลด" · ข้อมูล Supabase ไม่ผ่านแคช · หน้าอื่น (เช่น dev/) ไม่แคช · หน้าตัวอย่าง (mock) ไม่ลงทะเบียน (`window.__swForce` ในเทสต์) · **deploy ต้อง copy `dev/sw.js` → `sw.js` ด้วย** · เทสต์ `tsw`
- **สรุปการเข้างานประจำวัน** (`prod/p_dsum.js`, `patch_dsum.py` รันหลัง patch_workhrs · SQL `dev/supabase/daily_summary.sql`): pg_cron `wifi-daily-summary` ทุกนาทีเรียก `summary_tick()` → ถึง `settings.sum_time` (ค่าตั้งต้น 09:00 — กะข้ามคืนของเมื่อวานจบครบ ช้าสุด 08.30) + `sum_on` + วันนี้ยังไม่ส่ง (`sum_sent`) → `notify_users('{}','สรุปการเข้างานเมื่อวาน', summary_text(...), 'sum')` = กระดิ่ง + Web Push เฉพาะผู้ดูแล · ข้อมูล `summary_data(วันที่)` แยกทีม A/B: ตรงเวลา/สาย (late_flag)/ไม่ลงเวลา/ลา (กะของวัน = overrides หรือ regular_of แบบ demo_tick, Operation/ผู้ดูแลที่มาทำแทนไม่นับ) · หน้าเว็บผู้ดูแล: หน้าต่าง `#dsumbox` เด้งวันละครั้งหลังระบบส่งแล้ว (จำในเครื่อง `wc-dsum-<id>`) เลื่อนดูวันก่อนได้ (`daily_summary`, ย้อนได้ 1 ปี) · กดแจ้งเตือนสรุปเปิดหน้าต่าง · ตั้งค่าที่ Admin tool › กฎ (การ์ด `dsumCard`, `admin_set_summary`) · หน้าตัวอย่าง (artifact) ใส่ `window.__dsumDemo=1` ให้เห็นหน้าต่าง · เทสต์ `tdsum`
- **เขตลงเวลา** (`prod/p_zone.js`, `patch_zone.py` รันหลัง patch_xlgrid · SQL `dev/supabase/zone_remind.sql`): `settings.zone_on/zone_places/zone_rules` · กะ+วันในสัปดาห์ที่เลือก (ค่าตั้งต้น A 08.30/10.00 จ.–ศ., B 07.00 จ.+ศ.) ต้องเปิดตำแหน่งและอยู่ห่างสถานที่ ≤ รัศมี (+GPS คลาดเคลื่อน ≤ 50 ม.) ทั้งเข้าและออก · วันหยุดราชการไม่บังคับ · บังคับแม้ปิดสวิตช์ geo_required · เว็บ `zoneReqD`/`zoneHit` ต้องตรงกับ `zone_req`/`zone_miss` ในฐานข้อมูล · `check_in`/`check_out` รับ `p_lat,p_lng,p_acc` แล้วตรวจซ้ำ · พนักงานเห็นแค่ "อยู่ในเขต/นอกเขต" + ชื่อสถานที่ (ไม่เห็นระยะห่าง/รัศมี — `zoneModalHtml` + `zone_miss`, SQL `dev/supabase/zone_hide_dist.sql`) ผู้ดูแลเห็นครบ · ผู้ดูแลตั้งที่ Admin tool › กฎ (`zoneCard`, `admin_set_zone`): วางพิกัด/ลิงก์ Google Maps → เห็นชื่อสถานที่ (`zoneParse`, `geoReverse`) · demo_loc ใส่ตำแหน่งในเขตให้กะที่บังคับ · หน้าตัวอย่าง `window.__zoneDemo` (ทุกกะทุกวัน) · เทสต์ `tzone`
- **แจ้งเตือนลงเวลาเข้า/ออกงาน** (`remCard` ใน p_zone.js, `settings.rem_in/rem_out`, `admin_set_remind(p_in,p_out,p_in_before,p_in_after,p_out_before,p_out_after)`): pg_cron `wifi-remind` ทุกนาที → `remind_tick()` ส่ง notifications `kind='remind'` to_ids=[คนในกะ] · **ผู้ดูแลตั้งนาทีเองได้** (ช่องเลือก `select[data-rf=ib|ia|xb|xa]` บันทึกทันที, SQL `dev/supabase/remind_times.sql`): `rem_in_before` ก่อนเข้างาน (null = open_before, ไม่เกิน open_before, 0 = ตรงเวลา) · `rem_in_after` เลยเวลาเข้างานยังไม่ลง (15) · `rem_out_before` ก่อนเลิกงาน (0 = ตรงเวลา) · `rem_out_after` เลยเวลาเลิกงานยังไม่ออก (15) · เว็บ `remCfg().t` · กันซ้ำด้วย `remind_log` · ไม่เตือนคนลา/Operation/ผู้ดูแล · พนักงานปิดเองที่กระดิ่ง (`prefs.remind`, `bell-remind`) · **ผู้ดูแลไม่เห็น/ไม่ได้ push** (RLS `notifications_read` + `push_claim` + `visibleNotes`) · ช่วง DEMO เก็บ demo=true → กระดิ่งอย่างเดียวไม่ push · เทสต์ `tzone`
- **ล็อกกะ (ไม่หมุน)**: ฐานข้อมูล `rota_step()` ใช้ใน `regular_of`/`shift_on` · `set_rotation(..., p_fixed text[])` · `set_rotation_b(..., p_fixed boolean)` · เว็บ `rotIdx()`/`isFixed()` ใน `prod/p_rota.js` (ต้องตรงกับ rota_step) · ช่องติ๊ก `#rotaFix0-3`, `#rotaBFix` · ตาราง 8 สัปดาห์มี 🔒 · mock `rotIdxM` · SQL `dev/supabase/rota_fixed.sql` · เทสต์ `trotafix` (ล็อกนาฬิกา 16 ธ.ค. 2569)
- **หน้าลงเวลาพอดีจอ** (`fitRing`, patch_mobile + `patch_homefit.py`): ปุ่มจะเล็กกว่า 250 → โหมด `tight` (เวลาเข้า–ออกงานเป็นแถวเดียว, ซ่อนบรรทัดกฎ, นาฬิกาเล็ก) · ยังไม่พอ (<170) → `tight2` ซ่อนบรรทัดวันที่ + ปุ่มเล็กได้ถึง 128 (ตัวหนังสือในปุ่มเล็กลงตาม) · เทสต์ `thome`, `tmobile` (ล็อกนาฬิกา พ. 23 ธ.ค. 2569 09.00) · `tmob` ล็อกนาฬิกาวันศุกร์ 18 ธ.ค. 2569
- กระดิ่ง: `renderChrome` สร้างแถบบนใหม่ทั้งแถบ → จำ `scrollTop` ของ `.pop` แล้วใส่คืน (กดอ่านแล้วรายการไม่เด้งขึ้นบน, `patch_bell.py`) · เทสต์ `tbell`
- ออกจากระบบ = เฉพาะเครื่องนี้ (`signOut({scope:'local'})`) ห้ามใช้ `signOut()` เฉย ๆ เพราะจะตัดทุกเครื่องของบัญชี · `adminFn` เจอ 401 → ต่ออายุแล้วลองใหม่ 1 ครั้ง ไม่ได้ → กลับหน้าล็อกอิน (เทสต์ `tsess`)
- Migration ที่ใช้ไปแล้ว: fix_function_search_path, add_must_change_pw, team_a_rotation_and_flex_shift, rotation_4_shifts_and_team_b_cycle, admin_attendance_and_multi_day_override, fix_forgot_checkout_and_admin_cancel_leave, drop_profiles_phone, admin_attendance_no_future, check_in_duplicate_message, profile_sort_order, attendance_locations, holidays_and_clear_data, leave_quota_avatar, staff_own_only, no_cover_option, demo_mode, web_push, demo_location, staff_no_location, daily_summary, rota_fixed, staff_theme_geo_perms, zone_remind, sick_backdate, loc_lock, shift_times, shift_emg, zone_hide_dist, remind_times (+ schema.sql ตั้งต้น)
- repo เป็นสาธารณะ: ห้ามใส่รหัสผ่านจริง, service key หรือข้อมูลส่วนตัวพนักงานลงไฟล์ใด ๆ
