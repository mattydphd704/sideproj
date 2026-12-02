# admin branch (log only)

This branch records admin requests handled for Gift Lists (group approvals, PIN resets, adding or removing people). It holds **only** `ADMIN_LOG.md` and never merges with code branches.

- Procedure: `.claude/skills/admin-requests/SKILL.md` on the working branch; protocol: `docs/ADMIN_PROTOCOL.md`.
- **No real data here (G38):** no group names, people's names, group codes, ids or hints. Plan files are never committed.
- The full record of each change is the server's audit log: `npm run admin -- --env <env> changes`.
