# Admin log

One row per change set (or per request the TPM decided to leave). Names-free by rule (G38). Newest at the bottom.

| Date | Env | Change ID | Ops (types × count) | Outcome | Notes |
|---|---|---|---|---|---|
| 2026-12-02 | prod | — (live check, plan refused, nothing stored) | member.add as joined ×1 | refused (REL-10) | prod-push1 gate check; no change set exists |
| 2026-12-02 | prod | prod-20261202-approve-1 | request.approve ×1 | applied | first real group on prod |
| 2026-12-03 | dev | dev-20261203-testgroup-1 | group.create ×1, member.add ×1 (3 made-up names) | applied | synthetic test group for BUG-013/014 re-check; sample items added via scripts/seed-dev-test.mjs |
| 2026-12-05 | dev | dev-20261205-p5-resolve-1 | comment.resolve ×6 (done) | applied | review round P5; waiting for TPM re-check |
| 2026-12-05 | dev | dev-20261205-p5-resolve-2 | comment.resolve ×2 (done) | applied | round P5 re-opened C1, C2; waiting for TPM re-check |
