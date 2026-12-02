-- 0008: "Ask for a PIN reset" from a new device (UI_INTERACTION_MAPS §7.4 B, S-2: TPM 2026-12-02).
-- A request is tied to the browser that sent it (token_hash): after the admin approves (member.resetPin),
-- only that browser can create the new PIN, so someone who only has the group code can't take over a name.
CREATE TABLE pin_reset_requests (
  id          TEXT PRIMARY KEY,
  group_id    TEXT NOT NULL REFERENCES groups(id),
  member_id   TEXT NOT NULL REFERENCES members(id),
  token_hash  TEXT NOT NULL,
  status      TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','declined','used')),
  created_at  INTEGER NOT NULL,
  decided_at  INTEGER
);
-- At most one open request (waiting, or approved and not used yet) per person.
CREATE UNIQUE INDEX uq_pin_reset_open ON pin_reset_requests(member_id) WHERE status IN ('pending','approved');
CREATE INDEX idx_pin_reset_status ON pin_reset_requests(status, created_at);
