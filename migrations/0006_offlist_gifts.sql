-- 0006: off-list gifts (FR-5.9, G48, UI_INTERACTION_MAPS §6.1).
-- An off-list gift is an item kept on the list of the person it's FOR (owner_member_id), created by a
-- giver, and visible ONLY to that giver (private_for_member_id). It is never sent to the person it's
-- for, never to anyone else, and never counts for fair share. Additive: existing rows keep NULL.
ALTER TABLE items ADD COLUMN private_for_member_id TEXT REFERENCES members(id);
CREATE INDEX idx_items_private_for ON items(private_for_member_id) WHERE private_for_member_id IS NOT NULL;
