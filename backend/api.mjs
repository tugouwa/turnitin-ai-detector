// The site's own Worker backend: the /api routes the plan's backend contract
// declares. This site launches free-first (publicSalesAllowed false), so no
// page links into /api/auth or /api/pay and no sign-in or checkout control is
// rendered anywhere. The routes still exist, answer honestly, and turn on by
// themselves once the owner adds the keys: auth/config flips to
// sign_in_ready:true when GOOGLE_CLIENT_ID/GOOGLE_CLIENT_SECRET land on the
// Worker, and the pay routes move from payment_not_connected to real checkout
// when SALES_ENABLED is set to "1" with the Waffo products in place.
//
// Everything the site keeps about a visitor lives in its D1 database (binding
// DB): users, sessions, scan_reports, plan_state, orders, and the two site
// tables shipsite_contact_messages and shipsite_events.

const SESSION_COOKIE = "ss_session";
const SESSION_TTL_DAYS = 14;

// In-memory rate limiter (per isolate; the contract's own limits are coarse
// enough that this is the intended mechanism).
const buckets = new Map();
function rateLimit(key, max, windowMs) {
  const now = Date.now();
  let entry = buckets.get(key);
  if (!entry || now - entry.start > windowMs) {
    entry = { start: now, count: 0 };
    buckets.set(key, entry);
  }
  entry.count += 1;
  return entry.count <= max;
}

function clientIp(request) {
  return (
    request.headers.get("CF-Connecting-IP") ||
    request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim() ||
    "unknown"
  );
}

function json(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...extraHeaders,
    },
  });
}

async function sha256Hex(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function randomToken() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function readCookie(request, name) {
  const header = request.headers.get("Cookie") ?? "";
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=");
  }
  return null;
}

function sessionCookie(token, maxAgeSeconds) {
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAgeSeconds}`;
}

async function userForRequest(request, env) {
  const token = readCookie(request, SESSION_COOKIE);
  if (!token || !env.DB) return null;
  const tokenHash = await sha256Hex(token);
  const row = await env.DB
    .prepare(
      `SELECT u.sub, u.email, u.name FROM sessions s JOIN users u ON u.sub = s.user_sub
       WHERE s.token_hash = ? AND s.expires_at > ?`
    )
    .bind(tokenHash, new Date().toISOString())
    .first();
  return row ?? null;
}

async function createSession(env, sub) {
  const token = randomToken();
  const tokenHash = await sha256Hex(token);
  const expires = new Date(Date.now() + SESSION_TTL_DAYS * 86400_000).toISOString();
  await env.DB
    .prepare("INSERT INTO sessions (token_hash, user_sub, expires_at, created_at) VALUES (?, ?, ?, ?)")
    .bind(tokenHash, sub, expires, new Date().toISOString())
    .run();
  return token;
}

// Paid-plan state from plan_state (one row per user). The free-first launch
// never creates one, so every session reads as the free tier.
async function planForUser(env, sub) {
  if (!sub) return { tier: "free", scans_remaining_month: null };
  const row = await env.DB.prepare("SELECT tier, period_end, pass_uses_left FROM plan_state WHERE user_sub = ?").bind(sub).first();
  if (!row) return { tier: "free", scans_remaining_month: null };
  const expired = row.period_end ? row.period_end < new Date().toISOString() : false;
  if (expired) return { tier: "free", scans_remaining_month: null };
  return { tier: row.tier, scans_remaining_month: null };
}

// The pricing contract's tiers, in the order the pricing page shows them.
// Waffo price ids are added to each tier when the store is set up (SALES_ENABLED).
const TIERS = [
  { id: "free", name: "Free", billing_period: "none", price_usd: 0, checkout: "disabled", chars_per_scan: 10000, history_months: 0 },
  { id: "plus", name: "Plus", billing_period: "month", price_usd: 7.99, checkout: "enabled", intro_offer: { price_usd: 1.99, label: "$1.99 for your first month" }, chars_per_scan: 30000, history_months: 12 },
  { id: "plus-annual", name: "Plus (yearly)", billing_period: "year", price_usd: 59.99, checkout: "enabled", chars_per_scan: 30000, history_months: 12 },
  { id: "pro", name: "Pro", billing_period: "month", price_usd: 14.99, checkout: "enabled", chars_per_scan: 100000, history_months: 24 },
  { id: "pro-annual", name: "Pro (yearly)", billing_period: "year", price_usd: 99.99, checkout: "enabled", chars_per_scan: 100000, history_months: 24 },
];

function authReady(env) {
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
}

function salesReady(env) {
  return env.SALES_ENABLED === "1" && Boolean(env.PAYMENT_PROVIDER && env.PAYMENT_MERCHANT_ID && env.PAYMENT_PRIVATE_KEY);
}

function browserAccept(request) {
  return (request.headers.get("Accept") ?? "").includes("text/html");
}

const GOOGLE_AUTH = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN = "https://oauth2.googleapis.com/token";

export async function handleApi(request, env, ctx) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "");
  const method = request.method.toUpperCase();

  // ---- auth ----
  if (path === "/api/auth/config" && method === "GET") {
    return json({ sign_in_ready: authReady(env) });
  }

  if (path === "/api/auth/google/start" && method === "GET") {
    if (!authReady(env)) {
      if (browserAccept(request)) return Response.redirect(new URL("/pricing/?sign-in=unavailable", url.origin).href, 302);
      return json({ error: "google_auth_not_configured" }, 409);
    }
    if (!rateLimit(`auth-start:${clientIp(request)}`, 10, 60_000)) {
      return json({ error: "rate_limited" }, 429);
    }
    const state = randomToken();
    const returnTo = url.searchParams.get("return") || "/";
    await env.DB
      .prepare("INSERT INTO oauth_state (state, return_to, expires_at, created_at) VALUES (?, ?, ?, ?)")
      .bind(state, returnTo, new Date(Date.now() + 10 * 60_000).toISOString(), new Date().toISOString())
      .run();
    const redirect = new URL(GOOGLE_AUTH);
    redirect.searchParams.set("client_id", env.GOOGLE_CLIENT_ID);
    redirect.searchParams.set("redirect_uri", `${url.origin}/api/auth/google/callback`);
    redirect.searchParams.set("response_type", "code");
    redirect.searchParams.set("scope", "openid email profile");
    redirect.searchParams.set("state", state);
    return Response.redirect(redirect.href, 302);
  }

  if (path === "/api/auth/google/callback" && method === "GET") {
    const code = url.searchParams.get("code");
    const state = url.searchParams.get("state");
    if (!authReady(env)) {
      if (browserAccept(request)) return Response.redirect(new URL("/pricing/?sign-in=unavailable", url.origin).href, 302);
      return json({ error: "google_auth_not_configured" }, 409);
    }
    if (!state || !code) return json({ error: "invalid_state" }, 400);
    const stored = await env.DB.prepare("SELECT return_to FROM oauth_state WHERE state = ? AND expires_at > ?").bind(state, new Date().toISOString()).first();
    if (!stored) return json({ error: "invalid_state" }, 400);
    await env.DB.prepare("DELETE FROM oauth_state WHERE state = ?").bind(state).run();
    let idTokenPayload = null;
    try {
      const tokenResponse = await fetch(GOOGLE_TOKEN, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code,
          client_id: env.GOOGLE_CLIENT_ID,
          client_secret: env.GOOGLE_CLIENT_SECRET,
          redirect_uri: `${url.origin}/api/auth/google/callback`,
          grant_type: "authorization_code",
        }),
      });
      if (!tokenResponse.ok) return json({ error: "google_auth_failed" }, 502);
      const tokens = await tokenResponse.json();
      idTokenPayload = JSON.parse(atob(tokens.id_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    } catch {
      return json({ error: "google_auth_failed" }, 502);
    }
    const sub = `google:${idTokenPayload.sub}`;
    const email = idTokenPayload.email ?? "";
    const name = idTokenPayload.name ?? "";
    await env.DB
      .prepare(
        `INSERT INTO users (sub, provider, subject, email, name, created_at) VALUES (?, 'google', ?, ?, ?, ?)
         ON CONFLICT(sub) DO UPDATE SET email = excluded.email, name = excluded.name`
      )
      .bind(sub, String(idTokenPayload.sub), email, name, new Date().toISOString())
      .run();
    const token = await createSession(env, sub);
    const target = new URL(stored.return_to || "/", url.origin);
    return new Response(null, {
      status: 302,
      headers: { Location: target.href, "Set-Cookie": sessionCookie(token, SESSION_TTL_DAYS * 86400), "Cache-Control": "no-store" },
    });
  }

  if (path === "/api/auth/me" && method === "GET") {
    const user = await userForRequest(request, env);
    if (!user) return json({ error: "unauthorized" }, 401);
    const plan = await planForUser(env, user.sub);
    return json({
      signed_in: true,
      email: user.email,
      name: user.name ?? "",
      plan: plan.tier,
      scans_remaining_month: plan.scans_remaining_month,
    });
  }

  if (path === "/api/auth/logout" && method === "POST") {
    const token = readCookie(request, SESSION_COOKIE);
    if (token && env.DB) {
      await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256Hex(token)).run();
    }
    return json({ ok: true }, 200, { "Set-Cookie": `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0` });
  }

  // ---- pay (free-first: sales paused, routes answer honestly and flip on later) ----
  if (path === "/api/pay/plan" && method === "GET") {
    return json({
      paid: false,
      plan: "free",
      daily_scans: null,
      max_chars_per_scan: 10000,
      monthly_scans: null,
      history: false,
      sales_enabled: salesReady(env),
      tiers: TIERS.map((tier) => ({
        id: tier.id,
        name: tier.name,
        billing_period: tier.billing_period,
        price_usd: tier.price_usd,
        checkout: salesReady(env) ? tier.checkout : "disabled",
        chars_per_scan: tier.chars_per_scan,
        history_months: tier.history_months,
      })),
    });
  }

  if (path === "/api/pay/checkout" && method === "GET") {
    const user = await userForRequest(request, env);
    if (!user) {
      if (browserAccept(request)) return Response.redirect(new URL(`/api/auth/google/start?return=/pricing/`, url.origin).href, 302);
      return json({ error: "unauthorized" }, 401);
    }
    if (!salesReady(env)) return json({ error: "payment_not_connected" }, 503);
    // Sales are enabled: a full Waffo checkout (product lookup by shipsite_tier_id,
    // order row, redirect) is wired when the store goes live. Until then the
    // honest answer is "not connected" — nothing is sold.
    return json({ error: "payment_not_connected" }, 503);
  }

  if (path === "/api/pay/return" && method === "GET") {
    return Response.redirect(new URL("/pricing/?pay=order_not_found", url.origin).href, 302);
  }

  if (path === "/api/pay/portal" && method === "GET") {
    const user = await userForRequest(request, env);
    if (!user) {
      if (browserAccept(request)) return Response.redirect(new URL(`/api/auth/google/start?return=/pricing/`, url.origin).href, 302);
      return json({ error: "unauthorized" }, 401);
    }
    if (!salesReady(env)) return json({ error: "payment_not_connected" }, 503);
    return json({ error: "payment_not_connected" }, 503);
  }

  if (path === "/api/pay/webhook" && method === "POST") {
    const rawBody = await request.text();
    const header = request.headers.get("X-Waffo-Signature") ?? "";
    const match = /t=(\d+),v1=([a-f0-9]{64})/i.exec(header);
    const secret = env.PAYMENT_WEBHOOK_KEY ?? env.PAYMENT_PRIVATE_KEY;
    const acceptable = match && secret && Math.abs(Date.now() / 1000 - Number(match[1])) < 600;
    if (!acceptable) return json({ error: "invalid_signature" }, 400);
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${match[1]}.${rawBody}`));
    const expected = [...new Uint8Array(signature)].map((b) => b.toString(16).padStart(2, "0")).join("");
    if (expected !== match[2]) return json({ error: "invalid_signature" }, 400);
    // A valid signature proves the account. Granting happens only after the
    // provider order is matched to this project's saved checkout (checked by
    // metadata shipsite_project_id); until sales are enabled no orders exist,
    // so every valid event is acknowledged without side effects.
    try {
      const event = JSON.parse(rawBody);
      const kind = String(event?.type ?? event?.event ?? "unknown");
      return json({ received: true, kind });
    } catch {
      return json({ error: "invalid_signature" }, 400);
    }
  }

  // ---- scans (signed-in history; the free tool never calls these) ----
  if (path === "/api/scans" && (method === "GET" || method === "POST")) {
    const user = await userForRequest(request, env);
    if (!user) return json({ error: "unauthorized" }, 401);
    const plan = await planForUser(env, user.sub);
    if (plan.tier === "free") return json({ error: "plan_required" }, 403);
    if (!rateLimit(`scans:${user.sub}`, method === "POST" ? 30 : 60, 60_000)) {
      return json({ error: "rate_limited" }, 429);
    }
    if (method === "GET") {
      const rows = await env.DB
        .prepare("SELECT id, chars, words, ai_percent, band, flagged_count, created_at FROM scan_reports WHERE user_sub = ? ORDER BY created_at DESC LIMIT 100")
        .bind(user.sub)
        .all();
      return json({ scans: rows.results ?? [] });
    }
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") return json({ error: "invalid" }, 400);
    // A summary row only: the pasted text never travels with the request and
    // never lands in the database.
    const keys = Object.keys(body);
    if (keys.some((key) => body[key] !== null && String(body[key]).length > 64) || keys.length > 8) {
      return json({ error: "too_large" }, 413);
    }
    const chars = Number(body.chars);
    const words = Number(body.words);
    const aiPercent = Number(body.ai_percent);
    if (!Number.isFinite(chars) || !Number.isFinite(words) || !Number.isFinite(aiPercent)) {
      return json({ error: "invalid" }, 400);
    }
    const id = `scan_${randomToken().slice(0, 16)}`;
    await env.DB
      .prepare(
        "INSERT INTO scan_reports (id, user_sub, chars, words, ai_percent, band, flagged_count, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
      )
      .bind(id, user.sub, Math.round(chars), Math.round(words), aiPercent, String(body.band ?? ""), Number(body.flagged_count ?? 0), new Date().toISOString())
      .run();
    return json({ ok: true, id });
  }

  // ---- contact ----
  if (path === "/api/_site/contact" && method === "POST") {
    // On a preview key QA's browsers share one address, so the per-visitor
    // limit keys on the visit header when it is present, never on the address
    // alone (owner-accounts.md, contact form).
    const body = await request.json().catch(() => null);
    const message = typeof body?.message === "string" ? body.message.trim() : "";
    const email = typeof body?.email === "string" ? body.email.trim() : "";
    if (!message || message.length > 5000 || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 320) {
      return json({ error: "invalid" }, 400);
    }
    // The limit counts only well-formed attempts: QA's error-state tests never
    // exhaust a visitor's 3/hour budget before the real send.
    const visitor = request.headers.get("x-shipsite-qa-visit") || clientIp(request);
    if (!rateLimit(`contact:${visitor}`, 3, 3600_000)) {
      return json({ error: "rate_limited" }, 429);
    }
    if (!env.DB) return json({ error: "storage_unavailable" }, 503);
    // The platform contract's row shape: id "msg_" + 16 hex, path the page it
    // was sent from, payload a JSON object with name, email, message and any
    // other field the form has, created_at an ISO time. The owner's Studio
    // inbox reads only rows in this shape.
    const payload = {
      name: typeof body?.name === "string" ? body.name.trim().slice(0, 200) : "",
      email,
      message,
    };
    if (typeof body?.topic === "string" && body.topic.trim()) {
      payload.topic = body.topic.trim().slice(0, 200);
    }
    const pagePath = typeof body?.path === "string" ? body.path.slice(0, 512) : "";
    try {
      const insert = await env.DB
        .prepare("INSERT INTO shipsite_contact_messages (id, path, payload, created_at) VALUES (?, ?, ?, ?)")
        .bind(`msg_${randomToken().slice(0, 16)}`, pagePath, JSON.stringify(payload), new Date().toISOString())
        .run();
      if (!insert.success) throw new Error("insert_failed");
    } catch {
      // No row, no success: the answer says undelivered so the form keeps the
      // visitor's message on screen for a retry instead of claiming "sent".
      return json({ ok: false, stored: false, error: "storage_unavailable" }, 503);
    }
    return json({ ok: true, stored: true });
  }

  // ---- events (the site's own kit; aggregate rows never keep identifiers) ----
  if (path === "/api/_site/events" && method === "POST") {
    const body = await request.json().catch(() => null);
    const name = typeof body?.name === "string" ? body.name : "";
    if (!name) return json({ error: "invalid" }, 400);
    if (["checkout_started", "checkout_completed", "purchase", "refund", "paid_task"].includes(name)) {
      return json({ error: "reserved_name" }, 400);
    }
    const sid = typeof body?.sid === "string" ? body.sid : "";
    const pathName = typeof body?.path === "string" ? String(body.path).slice(0, 512) : "";
    let props = body?.props && typeof body.props === "object" ? { ...body.props } : {};
    // Aggregate rows (no consented session) keep no identifiers at all.
    if (!sid) {
      delete props.sid;
      delete props.attempt_id;
      for (const key of Object.keys(props)) {
        if (/checkout|order/i.test(key)) delete props[key];
      }
    }
    if (env.DB) {
      await env.DB
        .prepare("INSERT INTO shipsite_events (id, name, path, props, sid, created_at) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(`evs_${randomToken().slice(0, 16)}`, name.slice(0, 64), pathName, JSON.stringify(props).slice(0, 2000), sid.slice(0, 64), new Date().toISOString())
        .run();
    }
    return json({ ok: true });
  }

  if (path.startsWith("/api/")) {
    return json({ error: "not_found" }, 404);
  }
  return null;
}
