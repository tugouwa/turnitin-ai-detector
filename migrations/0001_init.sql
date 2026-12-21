-- AI Detector: the site's D1 schema (binding DB).
-- users + sessions: sign-in (turns on when GOOGLE_CLIENT_ID/SECRET land on the Worker).
-- scan_reports: paid scan history (summaries only, never the pasted text).
-- plan_state: per-visitor plan state after a grant.
-- orders: pending and settled Waffo orders, matched to this project's checkouts.
-- shipsite_contact_messages / shipsite_events: the contact form and the site's own events.

CREATE TABLE IF NOT EXISTS users (
  sub TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  subject TEXT NOT NULL,
  email TEXT NOT NULL,
  name TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_sub TEXT NOT NULL REFERENCES users(sub),
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions (user_sub);

CREATE TABLE IF NOT EXISTS oauth_state (
  state TEXT PRIMARY KEY,
  return_to TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  store_id TEXT,
  mode TEXT NOT NULL,
  tier_id TEXT NOT NULL,
  period TEXT,
  status TEXT NOT NULL,
  amount_usd REAL,
  currency TEXT,
  provider_order_id TEXT,
  customer_email TEXT,
  user_sub TEXT,
  buyer_cookie TEXT,
  checkout_payload TEXT,
  granted_at TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_orders_provider ON orders (provider_order_id);
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders (user_sub);

CREATE TABLE IF NOT EXISTS plan_state (
  user_sub TEXT PRIMARY KEY REFERENCES users(sub),
  tier TEXT NOT NULL,
  period_end TEXT,
  pass_uses_total INTEGER,
  pass_uses_left INTEGER,
  source_order_id TEXT,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS scan_reports (
  id TEXT PRIMARY KEY,
  user_sub TEXT NOT NULL REFERENCES users(sub),
  chars INTEGER NOT NULL,
  words INTEGER NOT NULL,
  ai_percent REAL NOT NULL,
  band TEXT,
  flagged_count INTEGER,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_scans_user ON scan_reports (user_sub, created_at);

CREATE TABLE IF NOT EXISTS shipsite_contact_messages (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  message TEXT NOT NULL,
  user_agent TEXT,
  ip_hash TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT,
  props TEXT,
  sid TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_events_name ON shipsite_events (name);
