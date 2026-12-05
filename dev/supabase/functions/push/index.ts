// Edge Function "push" (verify_jwt = false) — 5 ธ.ค. 2569
// ทริกเกอร์ push_on_notify ในฐานข้อมูลเรียกเมื่อมีแจ้งเตือนใหม่ ส่ง { id } มา
// → push_claim(id) จองแจ้งเตือนนั้น (ส่งได้ครั้งเดียว ภายใน 10 นาทีหลังสร้าง ใครเรียกซ้ำก็ไม่ส่งซ้ำ)
//   แล้วได้รายชื่อเครื่องที่สมัครไว้ของผู้รับ + จำนวนที่ยังไม่อ่าน (ตัวเลขบนไอคอน)
// → ส่ง Web Push (VAPID) · เครื่องที่เลิกใช้แล้ว (404/410) ลบทิ้ง
// ความลับ: VAPID_PRIVATE (ตั้งใน Supabase › Edge Functions › Secrets ไม่เก็บในไฟล์)
import webpush from "npm:web-push@3.6.7";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
// กุญแจสาธารณะ (เปิดเผยได้ ตรงกับ VAPID_PUB ในหน้าเว็บ) · กุญแจลับอ่านจาก secret VAPID_PRIVATE
const VAPID_PUBLIC = "BBmYIP6yvlefSACO0aLQWYSX_eHD4D9uNs78HEHn9SCjQ_VeELqeCsCSEbdx12zrGL7_obrVeqJfocq8tSSo5eI";
let ready = false;
function vapid(): boolean {
  if (ready) return true;
  const priv = Deno.env.get("VAPID_PRIVATE");
  if (!priv) return false;
  webpush.setVapidDetails("https://wifiworkload.github.io/wifi-check/", VAPID_PUBLIC, priv);
  return ready = true;
}
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("method not allowed", { status: 405 });
  let id = "";
  try { id = String((await req.json()).id || ""); } catch { /* ignore */ }
  if (!UUID.test(id)) return new Response("bad request", { status: 400 });
  if (!vapid()) return new Response("VAPID_PRIVATE not set", { status: 503 });
  const { data, error } = await sb.rpc("push_claim", { p_id: id });
  if (error) return new Response("error", { status: 500 });
  let sent = 0, gone = 0, failed = 0;
  await Promise.all((data || []).map(async (r: Record<string, unknown>) => {
    const payload = JSON.stringify({
      title: r.title, body: r.body, tag: id,
      badge: r.badge ? Number(r.unread) || 0 : null,
    });
    try {
      await webpush.sendNotification(
        { endpoint: String(r.endpoint), keys: { p256dh: String(r.p256dh), auth: String(r.auth) } },
        payload, { TTL: 6 * 3600, urgency: "high" },
      );
      sent++;
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) { gone++; await sb.rpc("push_drop", { p_endpoint: r.endpoint }); }
      else failed++;
    }
  }));
  return Response.json({ sent, gone, failed });
});
