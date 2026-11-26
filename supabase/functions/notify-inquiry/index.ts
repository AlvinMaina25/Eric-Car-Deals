// Emails the business whenever something new arrives on the website, and says
// exactly WHERE it came from:
//   - public.inquiries   -> Contact page message, or an inquiry on a specific car page
//   - public.reservations -> a customer reserved a car
//   - public.cars (review_status = 'pending') -> a seller submitted a car on /sell
// Triggered by the database webhooks in supabase/inquiry-email-webhook.sql.
//
// Secrets (set in Supabase, never in the frontend):
//   RESEND_API_KEY   API key from resend.com
//   WEBHOOK_SECRET   same value as in the webhook SQL (x-webhook-secret header)
//   NOTIFY_TO        business inbox(es), comma separated, e.g. ericcardeals@gmail.com
//   NOTIFY_FROM      e.g. "Eric Car Deals <noreply@yourdomain.co.ke>"
//                    (until a domain is verified: "Eric Car Deals <onboarding@resend.dev>")
//   SITE_URL         public site address, e.g. https://ericcardeals.co.ke (no trailing slash)
// Supabase provides SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY automatically.
//
// The row is already saved before this runs, so an email failure never loses
// a customer's message.

type Row = Record<string, unknown>;
type Field = [string, unknown];

const esc = (s: unknown) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const SB_URL = Deno.env.get("SUPABASE_URL");
const SB_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const SITE = (Deno.env.get("SITE_URL") ?? "").replace(/\/$/, "");

async function rest(path: string): Promise<Row | null> {
  if (!SB_URL || !SB_KEY) return null;
  try {
    const res = await fetch(`${SB_URL}/rest/v1/${path}`, {
      headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` },
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as Row[];
    return rows[0] ?? null;
  } catch {
    return null;
  }
}

const getCar = (id: unknown) =>
  id
    ? rest(
        `cars?id=eq.${encodeURIComponent(String(id))}&select=id,slug,year,make,model,trim,price,currency,location`,
      )
    : Promise.resolve(null);

const carName = (c: Row | null) =>
  c ? [c.year, c.make, c.model, c.trim].filter(Boolean).join(" ") : "";
const carUrl = (c: Row | null) => (c && SITE ? `${SITE}/vehicles/${c.id}` : "");
const money = (c: Row | null) =>
  c && c.price != null ? `${c.currency ?? "KES"} ${Number(c.price).toLocaleString("en-KE")}` : "";

interface Built {
  source: string; // headline: where it came from
  subject: string;
  replyTo?: string;
  fields: Field[];
  link?: [string, string]; // [label, url]
  footer: string;
}

async function build(table: string, r: Row): Promise<Built | null> {
  if (table === "inquiries") {
    const car = await getCar(r.car_id);
    const fromCar = !!r.car_id;
    const source = fromCar
      ? `Car page: ${carName(car) || "a vehicle listing"}`
      : `Contact page${r.topic ? ` (topic: ${r.topic})` : ""}`;
    return {
      source,
      subject: `New inquiry — ${fromCar ? carName(car) || "car page" : "Contact page"} — ${String(r.name ?? "").slice(0, 60)}`,
      replyTo: r.email ? String(r.email) : undefined,
      fields: [
        ["From", `${source}`],
        ["Name", r.name],
        ["Email", r.email],
        ["Phone", r.phone || "—"],
        ...(fromCar && car ? ([["Car price", money(car)]] as Field[]) : []),
        ["Message", r.message],
      ],
      link: fromCar && car ? ["Open the car", carUrl(car)] : undefined,
      footer:
        "Reply to this email to answer the customer directly. Also saved in Admin → Inquiries.",
    };
  }

  if (table === "reservations") {
    const car = await getCar(r.car_id);
    const profile = r.user_id
      ? await rest(`profiles?id=eq.${encodeURIComponent(String(r.user_id))}&select=*`)
      : null;
    const name = profile?.full_name ?? profile?.name ?? "";
    return {
      source: `Reservation on: ${carName(car) || "a vehicle"}`,
      subject: `New reservation — ${carName(car) || "vehicle"}`,
      replyTo: profile?.email ? String(profile.email) : undefined,
      fields: [
        ["From", "Reservation (customer account)"],
        ["Customer", name || "—"],
        ["Email", profile?.email || "—"],
        ["Phone", profile?.phone || "—"],
        ["Car", carName(car)],
        ["Amount", `${r.currency ?? "KES"} ${Number(r.amount ?? 0).toLocaleString("en-KE")}`],
        ["Pickup date", r.pickup_date || "—"],
        ["Status", r.status],
      ],
      link: car ? ["Open the car", carUrl(car)] : undefined,
      footer: "Manage it in Admin → Reservations.",
    };
  }

  if (table === "cars") {
    if (r.review_status !== "pending" || !r.seller_id) return null; // only seller submissions
    const profile = await rest(
      `profiles?id=eq.${encodeURIComponent(String(r.seller_id))}&select=*`,
    );
    return {
      source: "Sell-your-car page (needs your approval)",
      subject: `Seller submission — ${carName(r as Row)}`,
      replyTo: profile?.email ? String(profile.email) : undefined,
      fields: [
        ["From", "Sell-your-car page"],
        ["Seller", profile?.full_name ?? profile?.name ?? "—"],
        ["Email", profile?.email || "—"],
        ["Phone", profile?.phone || "—"],
        ["Car", carName(r)],
        ["Asking price", money(r)],
        ["Location", r.location || "—"],
      ],
      footer: "It stays hidden from the public until you approve it in Admin → Vehicles.",
    };
  }

  return null;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });

  const secret = Deno.env.get("WEBHOOK_SECRET");
  if (!secret || req.headers.get("x-webhook-secret") !== secret) {
    return new Response("Unauthorized", { status: 401 });
  }

  const apiKey = Deno.env.get("RESEND_API_KEY");
  const to = (Deno.env.get("NOTIFY_TO") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const from = Deno.env.get("NOTIFY_FROM");
  if (!apiKey || !to.length || !from) {
    console.error("notify-inquiry: missing RESEND_API_KEY, NOTIFY_TO or NOTIFY_FROM");
    return new Response("Not configured", { status: 500 });
  }

  let payload: { type?: string; table?: string; record?: Row };
  try {
    payload = await req.json();
  } catch {
    return new Response("Bad request", { status: 400 });
  }
  if (payload.type !== "INSERT" || !payload.record) return new Response("Ignored", { status: 200 });

  const built = await build(payload.table ?? "inquiries", payload.record);
  if (!built) return new Response("Ignored", { status: 200 });

  const rows = built.fields
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 10px;border-bottom:1px solid #eee;color:#666;vertical-align:top;width:100px">${esc(k)}</td>` +
        `<td style="padding:6px 10px;border-bottom:1px solid #eee;white-space:pre-wrap">${esc(v)}</td></tr>`,
    )
    .join("");

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px">
      <h2 style="margin:0 0 4px">${esc(built.subject)}</h2>
      <p style="margin:0 0 12px;color:#444"><strong>Came from:</strong> ${esc(built.source)}</p>
      <table style="border-collapse:collapse;width:100%">${rows}</table>
      ${built.link ? `<p><a href="${esc(built.link[1])}">${esc(built.link[0])}</a></p>` : ""}
      <p style="color:#666;font-size:13px">${esc(built.footer)}</p>
    </div>`;

  const text =
    `Came from: ${built.source}\n` +
    built.fields.map(([k, v]) => `${k}: ${v ?? ""}`).join("\n") +
    (built.link ? `\n${built.link[0]}: ${built.link[1]}` : "");

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to, reply_to: built.replyTo, subject: built.subject, html, text }),
  });

  if (!res.ok) {
    console.error("notify-inquiry: Resend error", res.status, await res.text());
    return new Response("Email failed", { status: 502 });
  }
  return new Response("OK", { status: 200 });
});
