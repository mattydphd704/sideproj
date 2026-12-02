-- 0007: the group code is given when someone asks for a group (UI_INTERACTION_MAPS §7.1, TPM 2026-12-02).
-- The code is drawn when the request is sent, shown to the requester to save, and used for the group on
-- approval. A declined request's code is never used. Additive: older requests keep NULL.
ALTER TABLE group_requests ADD COLUMN reserved_group_code TEXT CHECK (reserved_group_code IS NULL OR length(reserved_group_code) = 8);
CREATE UNIQUE INDEX uq_group_requests_code ON group_requests(reserved_group_code) WHERE reserved_group_code IS NOT NULL;
