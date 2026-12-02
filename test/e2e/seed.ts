// Direct database access for E2E setup steps that have no screen yet (admin actions).
import { getPlatformProxy } from "wrangler";
import { createGroup } from "../../src/worker/services/groups";
import { addPendingMember, resetPin } from "../../src/worker/services/members";
import { approveRequest, declineRequest } from "../../src/worker/services/groupRequests";

async function withDb<T>(fn: (db: D1Database) => Promise<T>): Promise<T> {
  // The local server and this helper share one SQLite file; a write can briefly find it locked (BUG-011). Retry.
  for (let attempt = 1; ; attempt++) {
    const p = await getPlatformProxy<{ DB: D1Database }>({ configPath: "wrangler.jsonc", persist: { path: ".e2e-state/v3" } });
    try { return await fn(p.env.DB); }
    catch (e) { if (attempt >= 4 || !String(e).includes("SQLITE_BUSY")) throw e; }
    finally { await p.dispose(); }
    await new Promise((r) => setTimeout(r, 250 * attempt));
  }
}

export const seed = {
  group: (name: string, pending: string[] = []) => withDb(async (db) => {
    const g = await createGroup(db, { name, currency: "USD", createdVia: "admin" });
    for (const n of pending) await addPendingMember(db, g.id, n);
    return { ...g, display: `${g.group_code.slice(0, 4)}-${g.group_code.slice(4)}` };
  }),
  /** All E2E traffic comes from one address, so rate-limit counters are cleared between tests. */
  clearRateLimits: () => withDb((db) => db.prepare("DELETE FROM rate_limits").run().then(() => undefined)),
  latestRequestId: (groupName: string) => withDb((db) =>
    db.prepare("SELECT id FROM group_requests WHERE requested_group_name = ? ORDER BY created_at DESC LIMIT 1").bind(groupName).first<{ id: string }>().then((r) => r!.id)),
  approve: (id: string) => withDb((db) => approveRequest(db, id)),
  decline: (id: string) => withDb((db) => declineRequest(db, id)),
  /** What the admin's member.resetPin does (§7.4 B): reset, and approve an in-app request if there is one. */
  adminResetPin: (groupId: string, name: string) => withDb(async (db) => {
    const m = (await db.prepare("SELECT id FROM members WHERE group_id = ? AND display_name_norm = ? AND status = 'joined'").bind(groupId, name.toLowerCase()).first<{ id: string }>())!;
    await resetPin(db, m.id);
    await db.prepare("UPDATE pin_reset_requests SET status = 'approved', decided_at = ? WHERE member_id = ? AND status = 'pending'").bind(Date.now(), m.id).run();
  }),
};
