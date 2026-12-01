-- Migration 0004: review comments left on the dev app (docs/DEV_REVIEW.md, G40).
-- Only written where the comment tool is switched on (REVIEW_TOOL=on, never prod).
-- Comments can quote the TPM's real data (G38): they stay in the database and never go into the repo.
CREATE TABLE review_comments (
  id                 TEXT PRIMARY KEY,
  kind               TEXT NOT NULL CHECK (kind IN ('change','question','bug')),
  scope              TEXT NOT NULL CHECK (scope IN ('here','screen','all')),   -- this screen here · everywhere this screen appears · whole app
  screen_key         TEXT NOT NULL CHECK (length(screen_key) BETWEEN 1 AND 40),
  screen_label       TEXT NOT NULL CHECK (length(screen_label) BETWEEN 1 AND 100),
  path               TEXT NOT NULL CHECK (length(path) <= 300),                -- group codes replaced by <code>
  element            TEXT NOT NULL CHECK (length(element) BETWEEN 1 AND 140),
  copy_id            TEXT CHECK (copy_id IS NULL OR length(copy_id) <= 40),
  note               TEXT NOT NULL CHECK (length(note) BETWEEN 1 AND 4000),     -- first note up to 1,000; re-open notes are appended
  status             TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','done','wontfix')),
  resolution         TEXT CHECK (resolution IS NULL OR length(resolution) <= 1000),
  resolved_at        INTEGER,
  confirmed_at       INTEGER,
  reopened_count     INTEGER NOT NULL DEFAULT 0,
  author_token_hash  TEXT NOT NULL,                                            -- SHA-256 of the browser's reviewer cookie
  author_member_id   TEXT REFERENCES members(id),
  author_name        TEXT CHECK (author_name IS NULL OR length(author_name) <= 30),
  viewport           TEXT CHECK (viewport IS NULL OR length(viewport) <= 20),
  app_version        TEXT CHECK (app_version IS NULL OR length(app_version) <= 40),
  created_at         INTEGER NOT NULL,
  updated_at         INTEGER NOT NULL,
  CHECK (status = 'open' OR (resolution IS NOT NULL AND resolved_at IS NOT NULL)),
  CHECK (confirmed_at IS NULL OR status <> 'open')
);
CREATE INDEX idx_review_comments_status ON review_comments(status, created_at);
CREATE INDEX idx_review_comments_author ON review_comments(author_token_hash);
