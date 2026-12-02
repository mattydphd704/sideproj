# Releases: what's on dev, what's on prod

| | |
|---|---|
| **Purpose** | Keep dev (where every change and review round lands) separate from prod, and move things to prod on purpose, one push at a time. |
| **Rules** | Nothing reaches prod except through a push the owner approves. Each push lists its scope and passes the gate, or records what the owner waived for that push. |

## 1. Environment ledger
| Item | What | On dev | On prod |
|---|---|---|---|
| F1 | … | ✅ built (date) | push1 (planned) |
| Dev-only | review tools, test shortcuts | ✅ | **Never** |

## 2. push1
**Status:** PLANNED / IN BUILD / READY / RELEASED (date)

### 2.1 Scope
### 2.2 Gate
| Gate | State | Needed (from whom) |
|---|---|---|
| Tests and audit | ⏳ | |
| UAT sign-off | ⏳ | owner |
| Infrastructure / secrets / access | ⏳ | owner |
| Backup and restore tested | ⏳ | engineer |
| Go-ahead for this scope | ⏳ | owner |
| Data checkpoint | ⏳ | owner |
| No open flags or comments | ⏳ | |
| Test-only shortcuts removed | ⏳ | |
| Scope complete, questions decided | ⏳ | |

### 2.3 Decisions (PP1-nn)
| # | Question | Recommendation | Decision |
|---|---|---|---|

### 2.4 Deploy log
### 2.5 Retro (after release)
