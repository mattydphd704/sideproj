# Real-time review tracking: summary for a test plan

Paste or adapt this into a project's test approach.

| Stage | Tool | Each record holds | States | How it's read |
|---|---|---|---|---|
| Prototype | Flag and result buttons in the review page; shared store with `flags` and `runs` | scenario, screen, element, wording ID, note, kind, scope (scenario / global screen / whole app) | flag: open → done (+ resolution); scenario: pass / needs changes / **re-check** after a later global fix | the engineer reads both collections at the start of each round; the owner sees "N of M working" live |
| Dev | In-app Comment button (dev only), comments table | screen, path, element, wording ID, note, kind, scope, app version, viewport | open → done / won't fix (+ resolution) → **please re-check** → confirmed or re-opened | a CLI lists by state; resolutions are audited change sets the owner approves; the owner walks "Review changes" in place |
| Release | releases doc + results file | feature state per environment; each gate item with evidence | per push | owner and engineer before any production push |

Why it's part of testing: every piece of feedback is tied to an element and wording ID, can't be closed without the owner's confirmation, survives across sessions, and is counted by the release gate. Automated walkthrough tests keep the scenario cards true to the screens, and a wording-sync test keeps the maps true to the code.
