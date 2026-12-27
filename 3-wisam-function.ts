// خدمة وسام سمارت: إنشاء حسابات المناديب، وكلمات المرور، وإرسال إشعارات الجوال.
// تُلصق كما هي في Supabase > Edge Functions باسم wisam. المفاتيح تأتي من Supabase تلقائيًا.
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const url = Deno.env.get("SUPABASE_URL")!;
const key = (() => {
  try { const k = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}"); const v = k.default ?? Object.values(k)[0]; if (v) return v as string; } catch (_) { /* المفتاح القديم */ }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
})();
const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
class Refuse extends Error {}
const need = (ok: unknown, code: string) => { if (!ok) throw new Refuse(code); };
const must = <T>(r: { data: T; error: { message: string } | null }) => { if (r.error) throw new Error(r.error.message); return r.data; };
const strong = (p: unknown) => typeof p === "string" && p.length >= 8 && p.length <= 72;

async function vapid() {
  const read = async () => must(await db.from("app_secrets").select("value").eq("key", "vapid").maybeSingle())?.value;
  let v = await read();
  if (!v) { await db.from("app_secrets").upsert({ key: "vapid", value: webpush.generateVAPIDKeys() }, { onConflict: "key", ignoreDuplicates: true }); v = await read(); }
  return v as { publicKey: string; privateKey: string };
}

async function flush() {
  // كل إشعار يُحجز مرة واحدة، فلا يصل مرتين
  const list = must(await db.from("notifications").update({ pushed_at: new Date().toISOString() }).is("pushed_at", null).gte("created_at", new Date(Date.now() - 36e5).toISOString()).select("id,kind,title,body,amount")) ?? [];
  if (!list.length) return 0;
  const subs = must(await db.from("push_subs").select("endpoint,p256dh,auth,user_id,profiles!inner(role,active)").eq("profiles.role", "admin").eq("profiles.active", true)) ?? [];
  if (!subs.length) return 0;
  const sets = must(await db.from("notify_settings").select("*")) ?? [];
  const keys = await vapid(); let sent = 0;
  for (const s of subs) {
    const c = sets.find((x) => x.user_id === s.user_id) ?? { kinds: ["collect", "visit", "task", "order", "late"], min_amount: 0 };
    for (const n of list.sort((a, b) => a.id - b.id)) {
      if (!c.kinds.includes(n.kind) || (n.kind === "collect" && Number(n.amount) < Number(c.min_amount))) continue;
      try {
        const q = webpush.generateRequestDetails({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify({ id: n.id, title: n.title, body: n.body }),
          { TTL: 86400, urgency: "high", vapidDetails: { subject: url.startsWith("https") ? url : "https://supabase.com", ...keys } });
        const { "Content-Length": _l, ...headers } = q.headers as Record<string, string>;
        const r = await fetch(q.endpoint, { method: "POST", headers: Object.fromEntries(Object.entries(headers).map(([a, b]) => [a, String(b)])), body: q.body });
        if (r.status === 404 || r.status === 410) { await db.from("push_subs").delete().eq("endpoint", s.endpoint); break; }
        if (r.ok) sent++; else console.error("push", r.status);
      } catch (e) { console.error("push", (e as Error).message); }
    }
  }
  return sent;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer /i, "");
    const { data: { user } } = await db.auth.getUser(token);
    need(user, "login");
    const me = must(await db.from("profiles").select("id,role,active").eq("id", user!.id).maybeSingle());
    need(me?.active, "login");
    const b = await req.json();
    if (b.action === "flush") return reply({ sent: await flush() }); // متاح للمندوب: يرسل المعلّق فقط

    need(me!.role === "admin", "not_allowed");
    if (b.action === "push_key") return reply({ key: (await vapid()).publicKey });
    if (b.action === "create_user") {
      const username = String(b.username ?? "").trim().toLowerCase(), name = String(b.name ?? "").trim();
      need(/^[a-z0-9._]{3,20}$/.test(username), "bad_username"); need(name, "bad_name"); need(strong(b.password), "weak_password");
      need(must(await db.from("branches").select("id").eq("id", Number(b.branch_id)).maybeSingle()), "bad_branch");
      need(!must(await db.from("profiles").select("id").eq("username", username).maybeSingle()), "username_taken");
      const { data, error } = await db.auth.admin.createUser({ email: `${username}@wisamsmart.internal`, password: b.password, email_confirm: true });
      if (error) throw new Refuse(/already|exists/i.test(error.message) ? "username_taken" : /password|weak|pwned/i.test(error.message) ? "weak_password" : "create_failed");
      try {
        must(await db.from("profiles").insert({ id: data.user.id, username, full_name: name, role: "rep" }));
        must(await db.from("sellers").insert({ name, branch_id: Number(b.branch_id), user_id: data.user.id }));
      } catch (e) { await db.auth.admin.deleteUser(data.user.id); throw e; }
      return reply({ ok: true });
    }
    if (b.action === "reset_password") {
      need(strong(b.password), "weak_password");
      const t = must(await db.from("profiles").select("id,role").eq("id", b.user_id).maybeSingle());
      need(t && (t.role === "rep" || t.id === me!.id), "not_allowed");
      const { error } = await db.auth.admin.updateUserById(t!.id, { password: b.password });
      if (error) throw new Refuse(/password|weak|pwned/i.test(error.message) ? "weak_password" : "failed");
      return reply({ ok: true });
    }
    if (b.action === "set_active") {
      const t = must(await db.from("profiles").select("id,role").eq("id", b.user_id).maybeSingle());
      need(t?.role === "rep", "not_allowed");
      must(await db.from("profiles").update({ active: !!b.active }).eq("id", t!.id));
      must(await db.from("sellers").update({ active: !!b.active }).eq("user_id", t!.id));
      const { error } = await db.auth.admin.updateUserById(t!.id, { ban_duration: b.active ? "none" : "876000h" });
      if (error) console.error(error.message);
      return reply({ ok: true });
    }
    throw new Refuse("bad_action");
  } catch (e) {
    if (e instanceof Refuse) return reply({ error: e.message }, e.message === "login" ? 401 : 400);
    console.error(e); return reply({ error: "failed" }, 500);
  }
});
