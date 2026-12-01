-- Migration 0005: record HOW a member became joined (G42, glossary B2).
-- 'pin'   = they set their own PIN: joined with a code or link, claimed a name the organiser added,
--           or were the requester of an approved group request.
-- 'admin' = the admin added them already joined, with no PIN yet (member.add "as": "joined";
--           test/beta workaround PR-007). The first PIN entered for the name becomes theirs.
-- Set once, when the member becomes joined, and never changed. NULL while not joined yet.
ALTER TABLE members ADD COLUMN joined_via TEXT CHECK (joined_via IS NULL OR joined_via IN ('pin','admin'));

-- Every member joined before this migration set their own PIN (the admin bypass didn't exist).
UPDATE members SET joined_via = 'pin' WHERE status = 'joined' OR (status = 'removed' AND joined_at IS NOT NULL);

-- The database refuses states that don't map to the glossary (C2), so no code path or test can
-- create them by accident.
CREATE TRIGGER trg_members_joined_via_insert BEFORE INSERT ON members
WHEN (NEW.status = 'joined' AND NEW.joined_via IS NULL) OR (NEW.status = 'pending' AND NEW.joined_via IS NOT NULL)
BEGIN
  SELECT RAISE(ABORT, 'members.joined_via must be set for joined members and empty for pending ones');
END;

CREATE TRIGGER trg_members_joined_via_update BEFORE UPDATE OF status, joined_via ON members
WHEN (NEW.status = 'joined' AND NEW.joined_via IS NULL) OR (NEW.status = 'pending' AND NEW.joined_via IS NOT NULL)
  OR (OLD.joined_via IS NOT NULL AND NEW.joined_via IS NOT OLD.joined_via)
BEGIN
  SELECT RAISE(ABORT, 'members.joined_via must be set for joined members, empty for pending ones, and never changed');
END;
