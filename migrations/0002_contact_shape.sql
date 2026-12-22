-- Reshape shipsite_contact_messages to the platform contract's row shape:
-- (id TEXT PRIMARY KEY, path TEXT, payload TEXT, created_at TEXT). The old
-- columns (email, message, user_agent, ip_hash) move into payload as JSON so
-- the owner's inbox, which reads only rows in the contract shape, sees them.
CREATE TABLE shipsite_contact_messages_new (
  id TEXT PRIMARY KEY,
  path TEXT,
  payload TEXT,
  created_at TEXT NOT NULL
);
INSERT INTO shipsite_contact_messages_new (id, path, payload, created_at)
  SELECT id, '', json_object('email', email, 'message', message), created_at
  FROM shipsite_contact_messages;
DROP TABLE shipsite_contact_messages;
ALTER TABLE shipsite_contact_messages_new RENAME TO shipsite_contact_messages;
