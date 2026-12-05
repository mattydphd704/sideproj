# UI Interaction Maps

| | |
|---|---|
| **Status** | **Section 1 (Getting in):** built, reviewed in prototype rounds R1–R3 and tested complete by the TPM (2026-11-21); this is also the **prod joining flow** (FR-1.12). **Sections 2–4:** preview screens on dev, under TPM review with the Comment button (rounds P1, P2; §2.0a, §2.0b). Feedback updates this document and the UI together; test UI-13 fails if the two disagree. |
| **Last updated** | 2026-12-02 |
| **Branch** | `claude/sharp-knuth-889h6a-ui-workflow` |
| **Design language** | shadcn/ui (ADR-15) |
| **Task IDs** | From `UI_TASK_MAP.md` |
| **Build approach** | APIs and UI built together, screen by screen (G18) |

**How to read a map.** Each task has:
1. a **flow** diagram;
2. **screens**: a text wireframe at phone width (360 px), with the shadcn component for each element in `code`;
3. a **wording table**: every piece of text on screen, word for word, each with an ID (`C-…`). In the code, all text lives in one file (`src/web/copy.ts`) under these same IDs, so wording can be reviewed and changed in one place;
4. an **API and errors table**: which call each step makes, and what the person sees for each possible error;
5. **accessibility notes**.

Wording uses the **recommended L-labels** from `UI_TASK_MAP.md` §6. If you change an L-label, every matching `C-` entry changes with it.

---

# Section 1: Getting in (T-01 to T-08, S-02 to S-04, S-06)

## 1.00 Global rules for every Getting-in screen and scenario *(added in TPM review round 2)*

**Why:** in round 2 the TPM found that scenarios didn't follow one shared logic. The same screen looked different from one scenario to the next because of data the tester couldn't see. Errors appeared at different moments, and one dropdown didn't open in the viewer. These rules apply to **every** screen and scenario in this section. Later sections will get their own global rules in the same form.

### One flow for all scenarios (GR-1) *(revised in review round 3)*
Every scenario is a path through this one map. No scenario has a step that isn't on it. **There's one way in: the Join screen.** Signing back in is part of it, not a separate screen.

```mermaid
flowchart TD
  E1([Invite link /j/CODE]) --> J
  E2([Home: type a code]) -->|Continue| J
  E3([Home: Start a new group]) --> N[Start a group: group details + Your name + About your PIN]
  J{{Join screen}} --> A["1. Have you already been added?<br/>lists EVERYONE in the group"]
  A -->|"Name of someone who has signed in before"| S["Enter your PIN"]
  A -->|"Name the organiser added, not signed in yet"| P["About your PIN: create, again, hint"]
  A -->|"No, I'm new here"| Y["Your name"]
  Y -->|"Name not taken"| P
  Y -->|"Name already in the group"| Q{"There's already someone called Alex. Is that you?"}
  Q -->|"Yes, that's me"| S
  Q -->|"No, I'm a different Alex"| Y2["Your name, e.g. Alex B"] --> P
  S -->|"Right PIN: Sign in"| IN[[Inside the group]]
  S -->|"Wrong PIN"| W2{"I don't have a PIN yet / I can't remember my PIN"}
  W2 -->|"I don't have a PIN yet"| Y2
  W2 -->|"I can't remember my PIN"| H["Hint + ask the organiser to reset"] --> S
  S -->|"5th wrong PIN"| L[Locked for 15 minutes]
  P -->|Join| IN
  N -->|Send request| WA[Waiting for approval] -->|Organiser approves| IN
  WA -->|Organiser declines| D[Declined: send a new request] --> N
```

### Same screen, same layout (GR-2) *(revised in review round 3)*
- **The Join screen always has the same blocks, in the same order,** whatever the group's data:
  1. Title and "Already here"
  2. **Have you already been added?** This is **always shown and always answered first**. It lists **everyone in the group** alphabetically, both people who have signed in before and people the organiser added who haven't yet, then "No, I'm new here". In a group with nobody in it, "No, I'm new here" is already chosen (G32).
  3. What comes next depends on the answer, and is always one of three blocks:
     - **Someone who has signed in before:** **Enter your PIN** only, with "Show my hint". A wrong PIN offers **I don't have a PIN yet** and **I can't remember my PIN**.
     - **Someone the organiser added:** **About your PIN** (Create a PIN, explanation, Enter your PIN again, optional hint).
     - **"No, I'm new here":** **Your name**, with the "Is that you?" check, then **About your PIN**.
  4. One main button: **Sign in** for someone who has signed in before, otherwise **Join {group}**.
- **Start a new group** uses exactly the same "Your name" field and **About your PIN** block, in the same order, with the same wording and the same checks.

### When problems are shown (GR-3)
| What | When it's checked | Where it shows |
|---|---|---|
| Required text (name, group name, code) | When you leave the field, and when you tap the main button | Red text right under the field |
| PIN length (4 numbers) | When you leave the PIN boxes, and on the main button | Under the PIN boxes |
| **PINs match** | **The moment the 4th number is typed** in "Enter your PIN again". A mismatch shows straight away; a match shows "PINs match." | Under "Enter your PIN again" |
| Hint contains the PIN | As you type the hint | Under the hint |
| Unanswered "Have you already been added?" | When you tap Join | Under the dropdown |
| Server checks (wrong code, name taken, wrong PIN) | When you tap the main button | Under the field they belong to |
| Blocking problems (locked, too many attempts) | When they happen | Red alert above the card; main button disabled |

An error clears as soon as the field it belongs to is changed. Main buttons stay enabled, so tapping them always shows what's missing, except during blocking problems.

### Dropdowns (GR-4)
Every dropdown uses the **phone's own picker** (a styled native `select`), so it opens on any device and inside any viewer. This applies to: Have you already been added? and Currency.

### Layout and feedback (GR-5, GR-6, GR-7)
- **GR-5:** Every screen except Home has **Back** at the top left. Each screen is one card. The main button spans the full width at the bottom of the card, with any secondary link under it.
- **GR-6:** Success messages appear briefly at the top of the screen. Field problems show in red under the field. Blocking problems show as a red alert above the card. Explanations show in a grey info box.
- **GR-7:** After you choose from a dropdown, focus moves to the next field. After an error, focus moves to the first field with a problem.

### Prototype data (GR-8)
Every scenario uses **the same Smith Family group** (code `SMTH-2345`):

| Member | State | PIN | Hint |
|---|---|---|---|
| Sam | Joined | 1234 | the old house number |
| Alex | Joined | 1234 | none |
| Jo | Joined | 2580 | the garden gate |
| Grandma | Added by the organiser, hasn't signed in | — | — |
| Uncle Ray | Added by the organiser, hasn't signed in | — | — |

Scenarios differ only in **how the person arrives** and **what this browser already knows**, for example new, already signed in, or holding a group request. Each scenario card shows both.


## 1.0 Screens in this section

| Screen | Address | Shown when |
|---|---|---|
| **Home** | `/` | The browser isn't in any group yet. *If it is, `/` opens the last group used instead.* |
| **Join** | `/j/<code>` (and `/j/<code>/back`), or after entering a code on Home | Someone has a group code. **Also where people sign back in** (round 3). |
| **Start a group** | `/new` | Someone taps "Start a new group" |
| **Waiting** | `/new` (same address, after sending) | A request has been sent and isn't decided yet |

Shared layout: one centred `Card`, at most 420 px wide. App name at the top. No tabs, because the person isn't in a group yet.

---

## 1.1 Home screen: T-02 (type a code), entry to T-05 and T-06

### Flow
```mermaid
flowchart TD
  open([Opens the app at /]) --> me{Browser already in a group?}
  me -->|Yes| last[[Open last group used]]
  me -->|No| home[Home screen]
  home -->|Types a code + Continue| look[Look up the code]
  look -->|Found| join[[Join screen]]
  look -->|Not found| err[Inline error under the code box]
  look -->|Too many tries| rl[Rate-limit alert]
  home -->|Start a new group| new[[Start a group screen]]
```

### Screen *(revised in TPM review round 1)*
```
┌────────────────────────────────────┐
│                                    │  ← header line, kept empty for future use
│ ┌ Card ──────────────────────────┐ │
│ │ Group code                     │ │  ← Label
│ │ ┌────────────────────────────┐ │ │
│ │ │ K7QM-4XTR                  │ │ │  ← Input (placeholder)
│ │ └────────────────────────────┘ │ │
│ │ Got an invite link? Just open  │ │
│ │ it. It fills this in for you.  │ │  ← helper text
│ │ [        Continue         ]    │ │  ← Button (primary, full width)
│ └────────────────────────────────┘ │
│ ─────────── or ───────────         │  ← Separator
│ [     Start a new group      ]     │  ← Button (outline, full width)
└────────────────────────────────────┘
```

### Wording
| ID | Element | Text |
|---|---|---|
| C-HOME-01 | Page title (browser tab) and the wordmark at the top of Home (G57) | Gift Lists |
| C-HOME-05 | Field label | Group code |
| C-HOME-06 | Placeholder | K7QM-4XTR |
| C-HOME-07 | Helper | Got an invite link? Just open it. It fills this in for you. |
| C-HOME-08 | Button | Continue |
| C-HOME-09 | Button while working | Checking… |
| C-HOME-10 | Divider | or |
| C-HOME-11 | Button | Start a new group |
| C-HOME-12 | Error: empty code | Enter the code you were given. |

*Removed in review round 1: C-HOME-02 ("Gift Lists" heading), C-HOME-03 (intro line) and C-HOME-04 ("Have a group code?"). These IDs won't be reused.*

### API and errors
| Step | Call | Result | What the person sees |
|---|---|---|---|
| Continue | `POST /api/groups/lookup {code}` | 200 | Join screen for that group |
| | | 400 `invalid_code` | Under the box: **C-ERR-CODE** |
| | | 429 `rate_limited` | **C-ERR-RATE** alert above the card; Continue disabled until the wait is over |
| | | No connection | **C-ERR-OFFLINE** toast |

### Accessibility
- The code box uses `autocapitalize="characters"`, `autocomplete="off"` and `inputmode="text"`. Lowercase and the dash are accepted anyway.
- Errors are linked to the box with `aria-describedby` and announced through an `aria-live` region. Focus returns to the box after an error.
- Buttons are at least 44 px tall.

---

## 1.2 Join screen: the one way in (T-01, T-03, T-04, T-05) *(rebuilt in review round 3)*

**Round 3 change (TPM):** someone who has signed in before **finds their name in the dropdown and just enters their PIN**. A wrong PIN offers "I don't have a PIN yet" or "I can't remember my PIN". A new person who types a name that's already taken is asked "Is that you?". If they're a different person, they pick a name that tells them apart, such as "Alex B". The separate Sign back in screen is gone; `/j/<code>/back` opens this same screen.

### Screen: first open
```
┌────────────────────────────────────┐
│ ← Back                             │  ← Button (ghost, small)
│ ┌ Card ──────────────────────────┐ │
│ │ Join Smith Family              │ │  ← CardTitle
│ │ Already here: Alex, Jo and Sam │ │  ← CardDescription
│ │ Have you already been added?   │ │  ← Label
│ │ ┌──────────────────────────┐ ▾ │ │  ← NativeSelect: everyone in the group
│ │ │ Choose your name         │   │ │     (A–Z) + "No, I'm new here"
│ │ └──────────────────────────┘   │ │
│ │ Been here before, or added by  │ │
│ │ the organiser? Choose your     │ │
│ │ name.                          │ │  ← helper
│ │ [   Join Smith Family     ]    │ │  ← Button (primary)
│ └────────────────────────────────┘ │
└────────────────────────────────────┘
```

### Screen: someone who has signed in before (e.g. Jo)
```
│ │ Have you already been added?   │ │
│ │ [ Jo                       ▾ ] │ │
│ │ Enter your PIN                 │ │  ← InputOTP, 4 slots
│ │ [  ][  ][  ][  ]               │ │
│ │ Show my hint                   │ │  ← link → "Your hint: …"
│ │ ── after a wrong PIN ──        │ │
│ │ That PIN didn't match…         │ │  ← red, under the PIN
│ │ [I don't have a PIN yet]       │ │  ← Button (outline)
│ │ [I can't remember my PIN]      │ │  ← Button (outline)
│ │ [          Sign in          ]  │ │  ← Button (primary)
```
- **I don't have a PIN yet** → an info box: "Then you're probably a different Jo. Choose 'No, I'm new here' and use a name that tells you apart, like 'Jo B'." with a **Use a different name** button. That button switches the dropdown to "No, I'm new here" and suggests "Jo B".
- **I can't remember my PIN** → shows their hint (or "You didn't set a hint.") and "Forgot your PIN? Ask the group organiser to reset it."
- **5th wrong PIN** → red "Too many wrong PINs" alert above the card. Sign in is disabled until the time shown.

### Screen: someone the organiser added (e.g. Grandma)
The dropdown shows Grandma, followed by the **About your PIN** block (Create a PIN, explanation, Enter your PIN again with the live "PINs match.", optional hint) and **Join Smith Family**. There's no name box, because the name is already set.

### Screen: "No, I'm new here"
**Your name**, then **About your PIN**, then **Join Smith Family**. If the name typed is already in the group (checked when leaving the box, or on Join):
```
│ │ Your name                      │ │
│ │ [ Alex                       ] │ │
│ │ ┌───────────────────────────┐  │ │
│ │ │ There's already someone   │  │ │
│ │ │ called Alex in Smith      │  │ │
│ │ │ Family. Is that you?      │  │ │
│ │ │ [Yes, that's me]          │  │ │  ← switches the dropdown to Alex → Enter your PIN
│ │ │ [No, I'm a different Alex]│  │ │  ← "Add something to tell you apart, like 'Alex B'."
│ │ └───────────────────────────┘  │ │
```

**How people get here:** by opening an invite link (`/j/<code>`), or by entering a code on Home. Someone already signed in on this browser skips this screen and goes straight into the group.

**Why "enter your PIN again" when creating:** the PIN is only needed rarely, and a typo would lock the person out of their own name later. *(Decision G24.)*

### Wording
| ID | Element | Text |
|---|---|---|
| C-JOIN-01 | Back link | Back |
| C-JOIN-02 | Title | Join {groupName} |
| C-JOIN-03 | Who's here (1–3 names; {names} reads like "Sam, Alex and Jo") | Already here: {names} |
| C-JOIN-04 | Who's here (more than 3; {names} is the first three) | Already here: {names} and {n} more |
| C-JOIN-05 | Who's here (nobody yet) | You're the first one here. |
| C-JOIN-06 | Name dropdown label | Have you already been added? |
| C-JOIN-07 | Name dropdown helper (round 3: lists everyone) | Been here before, or added by the organiser? Choose your name. |
| C-JOIN-08 | Name label (new people) | Your name |
| C-JOIN-09 | Name helper | This is how others in the group will see you. |
| C-JOIN-10 | PIN label | Create a PIN |
| C-JOIN-11 | PIN helper | 4 numbers. |
| C-JOIN-12 | PIN explanation (FR-1.6) | You won't need this PIN every time. You'll only need it if you open your list on another device, or after clearing your browser's cookies or cache. |
| C-JOIN-13 | Confirm label | Enter your PIN again |
| C-JOIN-14 | Button (new or added people) | Join {groupName} |
| C-JOIN-15 | Button while working | Joining… |
| C-JOIN-17 | Error: PINs differ (shown the moment the 4th number of the second PIN is typed, GR-3) | The two PINs don't match. Try again. |
| C-JOIN-18 | Error: name empty | Enter your name. |
| C-JOIN-19 | Welcome toast | Welcome to {groupName}! |
| C-JOIN-20 | Already-a-member toast | You're already in {groupName}. |
| C-JOIN-21 | Bad invite: title | This invite didn't work |
| C-JOIN-22 | Bad invite: body | The link may be mistyped or out of date. Ask the person who sent it for a new one, or enter a group code. |
| C-JOIN-23 | Bad invite: button | Enter a code |
| C-JOIN-24 | Dropdown placeholder | Choose your name |
| C-JOIN-25 | Dropdown option for new people | No, I'm new here |
| C-JOIN-26 | Hint label | PIN hint (optional) |
| C-JOIN-27 | Hint helper | A reminder only you will understand. Don't include your PIN. |
| C-JOIN-28 | Error: hint contains the PIN (shown as you type) | Your hint can't include your PIN. |
| C-JOIN-29 | Error: "Have you already been added?" not answered | Choose your name, or "No, I'm new here". |
| C-JOIN-30 | Confirmation the moment both PINs match | PINs match. |
| C-JOIN-31 | Error: second PIN incomplete when tapping Join | Enter your PIN again. |
| C-JOIN-32 | A new person typed a name already in the group | There's already someone called {name} in {groupName}. Is that you? |
| C-JOIN-33 | Button: it's them | Yes, that's me |
| C-JOIN-34 | Button: a different person | No, I'm a different {name} |
| C-JOIN-35 | Helper/error asking for a distinguishing name | Add something to tell you apart, like "{suggestion}". |

*Removed in review round 3: C-JOIN-16 ("Been here before? Sign back in"), C-ERR-NAME-TAKEN and C-ERR-NAME-TAKEN-LINK. The "Is that you?" question replaces them.*

### API and errors
| Step | Call | Result | What the person sees |
|---|---|---|---|
| Page opens | `GET /api/me` | Already a member | Goes straight in, with toast **C-JOIN-20** |
| Page opens | `POST /api/groups/lookup {code}` | 200 | The Join screen, dropdown filled with everyone in the group |
| | | 400 `invalid_code` | The "This invite didn't work" card (**C-JOIN-21 to C-JOIN-23**) |
| | | 429 `rate_limited` | **C-ERR-RATE** |
| Join (new or added person) | `POST /api/join {code, displayName, pin, pinHint?}` | 201 | Into the group, with toast **C-JOIN-19** |
| | | 409 `name_taken` (someone took the name a moment ago) | The same "Is that you?" question (**C-JOIN-32**) |
| | | 400 `validation` | Under the matching field: the API's message |
| Sign in (has signed in before) | `POST /api/recover {code, displayName, pin}` | 200 | Into the group, with toast **C-REC-12** (plus **C-REC-11** after a PIN reset) |
| | | 401 `invalid_credentials` | **C-ERR-CREDENTIALS**, PIN cleared, and the two buttons **C-REC-16** / **C-REC-17** |
| | | 423 `locked` | **C-ERR-LOCKED** alert with the end time. Sign in disabled until then. |
| Show my hint / I can't remember my PIN | `POST /api/groups/hint {code, displayName}` | 200 | **C-REC-14**, or **C-REC-15** if there's no hint |

The server is unchanged by round 3. It already offered join, recover and hint separately; the screen now chooses between them based on the name picked.

### Accessibility
- `InputOTP` has the label "PIN, 4 numbers" and a numeric keypad. It accepts pasting. Numbers are shown as typed.
- The name dropdown is the phone's own picker (GR-4). Choosing a name moves focus to the PIN boxes, or to the name box for new people.
- The "Is that you?" question is announced (`role="alert"`). Its two buttons are reachable by keyboard.

---

### How people reach the error states (scenarios for frames 06 and 07)
| Frame | Scenario that triggers it | What happens next |
|---|---|---|
| **06 PINs don't match** | While creating a PIN, the person types a different one in "Enter your PIN again", usually a typo. | The message shows as soon as the 4th number is typed and clears when fixed. Nothing is sent until both match. |
| **07 This invite didn't work** | The person opens an invite link whose code is wrong: a link copied only partly, mistyped by hand, or (once code rotation exists, B-002) an old link. | "Enter a code" takes them to Home to type the right code, or they ask the sender for a new link. |

## 1.3 Signing in: wording (part of the Join screen since round 3)

| ID | Element | Text |
|---|---|---|
| C-REC-05 | PIN label for someone who has signed in before | Enter your PIN |
| C-REC-06 | Button | Sign in |
| C-REC-07 | Button while working | Signing in… |
| C-REC-08 | Shown after "I can't remember my PIN" | Forgot your PIN? Ask the group organiser to reset it. |
| C-REC-11 | After a PIN reset (shown if the server accepted a new PIN) | Your PIN was reset, so the PIN you just entered is now your new PIN. |
| C-REC-12 | Success toast | Welcome back, {name}! |
| C-REC-13 | Link under the PIN | Show my hint |
| C-REC-14 | The hint | Your hint: {hint} |
| C-REC-15 | No hint was set | You didn't set a hint. |
| C-REC-16 | Button after a wrong PIN | I don't have a PIN yet |
| C-REC-17 | Button after a wrong PIN | I can't remember my PIN |
| C-REC-18 | Shown after "I don't have a PIN yet" | Then you're probably a different {name}. Choose "No, I'm new here" and use a name that tells you apart, like "{suggestion}". |
| C-REC-19 | Button under that message | Use a different name |
| C-ERR-CREDENTIALS | Wrong PIN | That PIN didn't match. Check it and try again. After 5 wrong tries, your name is locked for 15 minutes. |
| C-ERR-LOCKED-TITLE | Locked alert title | Too many wrong PINs |
| C-ERR-LOCKED-BODY | Locked alert body | For safety, {name} is locked until {time}. Try again then, or ask the group organiser to reset your PIN. |

*Removed in review round 3 with the separate Sign back in screen: C-REC-01, C-REC-02, C-REC-03, C-REC-04, C-REC-09 and C-REC-10.*

**S-04, the browser forgot who they are:** the app opens on Home. Their invite link or code takes them to the Join screen, where they choose their own name and enter their PIN.

---

## 1.4 Start a group: T-06 (ask), T-07 (wait), T-08 (declined)

### Flow
```mermaid
flowchart TD
  a([Taps 'Start a new group']) --> form[Group name, currency, your name, PIN x2]
  form --> send[Send request]
  send -->|OK| wait[Waiting screen; checks every 30 s]
  wait -->|Approved| inside[[Moved into the new group + toast C-NEW-20]]
  wait -->|Declined| no[Declined message + 'Send a new request']
  wait -->|Closes the page| later([Comes back later on the same device]) --> wait
```

### Screen: request form
```
┌────────────────────────────────────┐
│ ← Back                             │
│ ┌ Card ──────────────────────────┐ │
│ │ Start a new group              │ │  ← CardTitle
│ │ Tell us about your group. The  │ │
│ │ app's organiser approves new   │ │
│ │ groups.                        │ │  ← CardDescription
│ │ Group name                     │ │
│ │ ┌────────────────────────────┐ │ │
│ │ │ e.g. Smith Family          │ │ │  ← Input
│ │ └────────────────────────────┘ │ │
│ │ Currency                       │ │
│ │ ┌──────────────────────────┐ ▾ │ │  ← Select (default from device region)
│ │ │ US dollar (USD)          │   │ │
│ │ └──────────────────────────┘   │ │
│ │ Used when a price doesn't say. │ │  ← helper
│ │ Your name                      │ │
│ │ ┌────────────────────────────┐ │ │
│ │ └────────────────────────────┘ │ │
│ │ Create a PIN / Enter it again  │ │  ← same as the Join screen (4 numbers)
│ │ (PIN explanation alert)        │ │
│ │ PIN hint (optional)            │ │  ← same as the Join screen
│ │ [      Send request       ]    │ │
│ └────────────────────────────────┘ │
└────────────────────────────────────┘
```

### Screen: waiting
```
┌────────────────────────────────────┐
│ ┌ Card ──────────────────────────┐ │
│ │ ⏳ Waiting for approval        │ │  ← CardTitle with icon
│ │ We'll move you into "Smith     │ │
│ │ Family" as soon as it's        │ │
│ │ approved.                      │ │
│ │ ┌ Alert ─────────────────────┐ │ │
│ │ │ You can close this page.   │ │ │
│ │ │ Come back on this same     │ │ │
│ │ │ phone or computer to get   │ │ │
│ │ │ in.                        │ │ │
│ │ └────────────────────────────┘ │ │
│ │ Last checked: just now         │ │  ← muted
│ │ [       Check now         ]    │ │  ← Button (outline)
│ └────────────────────────────────┘ │
└────────────────────────────────────┘
```

### Wording
| ID | Element | Text |
|---|---|---|
| C-NEW-01 | Title | Start a new group |
| C-NEW-02 | Description | Tell us about your group. The app's organiser approves new groups. |
| C-NEW-03 | Group name label | Group name |
| C-NEW-04 | Group name placeholder | e.g. Smith Family |
| C-NEW-05 | Currency label | Currency |
| C-NEW-06 | Currency helper | Used when a price doesn't say. |
| C-NEW-07 | Your name label | Your name |
| C-NEW-08 | Button | Send request |
| C-NEW-09 | Button while working | Sending… |
| C-NEW-10 | Waiting title | Waiting for approval |
| C-NEW-11 | Waiting body | We'll move you into "{groupName}" as soon as it's approved. |
| C-NEW-13 | Last checked ({time} reads like "just now" or "5 minutes ago") | Last checked: {time} |
| C-NEW-14 | Button | Check now |
| C-NEW-15 | Declined title | Your request wasn't approved |
| C-NEW-16 | Declined body | Your request for "{groupName}" wasn't approved. If you think this is a mistake, contact the app's organiser. |
| C-NEW-17 | Declined button | Send a new request |
| C-NEW-18 | Error: group name empty | Enter a name for your group. |
| C-NEW-19 | Error: group name too long | Group names can be up to 60 characters. |
| C-NEW-20 | Approved toast | "{groupName}" is ready. Welcome! |

PIN, hint, name and PIN-explanation wording is reused from the Join screen (**C-JOIN-08 to C-JOIN-13, C-JOIN-17, C-JOIN-18, C-JOIN-26 to C-JOIN-28**).

### API and errors (these endpoints are new, built with this screen)
| Step | Call | Result | What the person sees |
|---|---|---|---|
| Send request | `POST /api/group-requests {groupName, currency, displayName, pin, pinHint?}` | 201, sets the `r_<id>` cookie | Waiting screen |
| | | 400 `validation` | Under the matching field |
| | | 429 `rate_limited` | **C-ERR-RATE** |
| Waiting (every 30 s, plus "Check now") | `GET /api/group-requests/current` | `pending` | Stay; update "Last checked" |
| | | `approved` | The server swaps the request cookie for a member cookie. The person moves into the group, with toast **C-NEW-20**. |
| | | `declined` | Declined message (**C-NEW-15 to C-NEW-17**) |
| | | No request cookie | Home screen |

### Accessibility
- Waiting status changes are announced through `aria-live="polite"`.
- Automatic checks pause while the tab is hidden (ADR-07).

---

## 1.5 Shared messages for this section

| ID | When | Text | Component |
|---|---|---|---|
| C-ERR-CODE | Unknown or mistyped code | That group code didn't work. Check it and try again. | Error text under the field |
| C-ERR-RATE | Too many attempts (S-03) | Too many attempts. Please wait {minutes} minutes and try again. | `Alert` (destructive) |
| C-ERR-OFFLINE | No connection (S-06) | You're offline. Check your connection and try again. | `Sonner` toast |
| C-ERR-SERVER | Unexpected error (S-07) | Something went wrong. Please try again. | `Sonner` toast |
| C-ERR-CSRF | Blocked request (shouldn't happen in normal use) | This request was blocked for security reasons. Refresh the page and try again. | `Sonner` toast |

---

## 1.6 Open points from this section

| # | Point | Proposed |
|---|---|---|
| G24 | Ask for the PIN twice when creating it? | **Yes.** It prevents typos that would lock a person out later. |
| G25 | After an admin PIN reset, tell the person their entered PIN is now the new one? | **Yes.** Add `pinWasReset: true` to the recovery response and show **C-REC-11**. |
| G26 | What do members call the admin on screen? | **"the group organiser"** (in v1, the app's single admin). Used in C-JOIN-07, C-REC-08 and C-NEW-02. |
| G27 | Currency default when requesting a group | Guess from the device's region, e.g. en-US → USD, en-GB → GBP. The person can change it. Show the 10 most common currencies first. |
| G28 | Show the 5-try lockout rule in the wrong-PIN message? | **Yes** (see C-ERR-CREDENTIALS). |

| G29 | PIN hint rules | Optional; up to 40 characters; can't contain the PIN (checked in the browser and on the server); shown on the Join screen only after the person picks their own name and taps "Show my hint"; cleared by an admin PIN reset. |
| G30 | **Security trade-off: 4-number PINs and hints** *(needs a TPM decision)* | A 4-number PIN has 10,000 combinations, compared with about 1.1 million for 4–6 numbers. Visible hints can also give clues. Today's limits (5 wrong tries, then 15 minutes locked) let a determined person try about 480 PINs a day against one name, so they'd have about a 50% chance of guessing it within roughly 10 days. **Proposed:** after 3 lockouts in 24 hours, lock the name until the organiser resets the PIN, and tell the organiser. |
| G32 | When a group has nobody in it yet, keep showing "Have you already been added?" | **Yes, with "No, I'm new here" already chosen.** The Join screen always has the same layout (GR-2). Since round 3 this is rare, because the dropdown lists everyone in the group. *(TPM to confirm.)* |
| G33 | Round 3 reverses round 1's R1-4 ("only show people who haven't signed in yet") | **Decided by TPM in round 3:** the dropdown lists everyone, so returning people find their own name. |
| G31 | The "Already here: Sam, Alex…" line shows the names of people who **have** joined. Keep it, given that the dropdown now only shows people who haven't? | **Keep it.** It confirms the right group, and members see each other's names anyway (FR-1.8). |

**Build note (2026-11-21):** the TPM said "go ahead and build", so G24–G28 and L14–L17 are built with the recommended values above. Any of them can be changed through feedback.

---

## 1.6a Temporary screen: inside a group (until Section 2)

After joining, people land on a simple placeholder until "My list" (Section 2) is mapped and built. It shows the group name, who you're signed in as, and a way to join another group (G20).

**TPM note (review round 3):** this screen is a placeholder and will be **replaced by each person's own home screen** once the next workflows are built. Everywhere this section says "inside the group", the final design lands the person on their home screen ("My list" for a first visit, per UI_TASK_MAP §5). Tracked as backlog B-016.

*Replaced on 2026-12-01 by the Sections 2–4 preview screens (§2.0). Its wording IDs C-TMP-GROUP-01 to 03 are retired; "Signed in as {name}" lives on as C-GRP-01 and "Join another group" as C-GRP-03.*

## 1.6b TPM review round 1 (2026-11-21): changes made

| # | Feedback | Change | Where |
|---|---|---|---|
| R1-1 | Frames 01–02: remove the "Gift Lists" heading but keep the header line; remove the intro line; remove "Have a group code?" | Heading text, intro and card title removed. The header line is kept as an empty space for future use. | §1.1; C-HOME-02/03/04 removed |
| R1-2 | How do people reach frames 06–08? | Scenarios written up, with a "How people get here" note on each screen. No UI change. | §1.2 (frames 06, 07), §1.3 (frame 08) |
| R1-3 | Show the PIN numbers; PINs are exactly 4 numbers; add an optional hint | Digits visible; 4 boxes; requirement changed (FR-1.4, NFR-4); hint added (G29) to Join and Start a group, with "Show my hint" on Sign back in | §1.2–§1.4; C-JOIN-11, C-JOIN-26–28, C-REC-13–15; migration 0002 |
| R1-4 | Frames 03–05: dropdown labelled "Have you already been added?"; only list people who haven't signed in for the first time | The name buttons are now a dropdown (plus "No, I'm new here") showing only not-yet-joined names. The requirement is recorded in FR-2.2. | §1.2; C-JOIN-06, C-JOIN-07, C-JOIN-24, C-JOIN-25 |

## 1.6e TPM review round 3 (2026-11-21): changes made

| # | Feedback (prototype flags and results) | Change |
|---|---|---|
| R3-1 | **Global flag (every screen):** "Start a new group" button not readable in dark mode | Outline buttons get a visible surface and border in dark mode, and borders are stronger throughout dark mode. Dark styling follows the viewer's own light/dark setting as well as the phone's. App-wide fix. |
| R3-2 | SC-05 result: "If a person has already signed in before, they'd see their name in the drop-down… then just enter their PIN." | The dropdown lists **everyone** in the group (reverses R1-4, G33). Choosing someone who has signed in before shows **Enter your PIN** only. The separate Sign back in screen is removed; GR-1 and GR-2 are rewritten. |
| R3-3 | SC-04 flag and result: duplicate names. Pick your name, wrong PIN, then "I don't have a PIN yet" or "I can't remember my PIN"; a different Alex should use "Alex B" | After a wrong PIN, two buttons: **I don't have a PIN yet** (explains, then suggests "Alex B" via **Use a different name**) and **I can't remember my PIN** (hint + ask the organiser). A new person typing a taken name is asked **"Is that you?"**, with Yes leading to their PIN and No leading to a distinguishing name. SC-04 rewritten; SC-13 added. |
| R3-4 | SC-11 flag: not needed visually; save for later | SC-11 removed from the prototype. The behaviour (an already-signed-in browser goes straight in) stays and is still tested (UI-03). Revisit when the home screen exists: backlog B-015. |
| R3-5 | SC-01 flag: the inside-the-group screen is a placeholder that will be replaced by each person's home screen | Recorded in §1.6a and backlog B-016. |

## 1.6d TPM review round 2 (2026-11-21): changes made

| # | Feedback (prototype results) | Change |
|---|---|---|
| R2-0 | "The prototype doesn't follow any global workflow logic; screens don't share the same design logic." | **Global rules GR-1 to GR-8 added (§1.00)** and applied to every screen and scenario. |
| R2-1 | SC-01: "PINs don't match" should show after the 4th number of the second PIN, not only when Join is tapped | GR-3: live check on the 4th digit, plus "PINs match." The same block is used on Start a group. |
| R2-2 | SC-02 failed (no note) | Likely cause: SC-02's group had nobody waiting to be added, so its Join screen had no dropdown, unlike SC-01 and SC-03. Fixed by GR-2 (dropdown always shown) and GR-8 (one shared group for all scenarios). *TPM to confirm this was the issue.* |
| R2-3 | SC-03: "Have you already been added?" didn't display | GR-4: every dropdown now uses the phone's own picker, which opens reliably inside the viewer. The scenario's steps now match the new layout. |

## 1.6c Clickable prototype and workflow scenarios

**Prototype:** https://claude.ai/artifact/MXW1Uugh9HiZn4ffTukGE7 (private to the TPM). It runs the **real** Section 1 screens in a phone frame against a pretend server inside the page. The pretend server uses the same validation code and messages as the real one. Nothing is sent to Cloudflare.

- **Flag something:** tap any element in the phone to flag a change, question or problem. The flag records the scenario, the screen, the element's text and its **C- wording ID**. "Flag the whole screen" covers layout feedback.
- **Did it match the expected outcome?** Mark each scenario "Works as expected" or "Needs changes", with an optional note. **"Works as expected" puts a green check** on the scenario in the list, and the top bar counts how many of the 12 are working.
- **Global change** (button above the phone): for a change that should apply everywhere the same screen appears. The form shows the scenarios it will affect. Choose **this scenario only**, **every scenario that shows this screen**, or **every screen in the app**. A global change appears in every scenario it affects and is resolved once, for all of them at the same time. If a global change is resolved after a scenario was marked as working, that scenario shows **Re-check** instead of its green check, so it gets tested again with the change in place.
- **Each scenario knows which screens it passes through** (Home, Join, Start a group / Waiting, Inside the group). Since round 3, signing back in happens on the Join screen. That's how a global change finds every scenario it affects.
- Flags and results are saved in the artifact's shared storage (`flags` and `runs`), where the engineer reads them. When a flag is resolved, it's marked **Done** with a short resolution.
- **Choosing a scenario:** all 12 are always listed at the top (or on the left on wide screens), grouped by workflow: **Joining a group** (SC-01, 02, 03, 11), **Signing back in** (SC-04, 05, 06), **Starting a new group** (SC-09, 10) and **Mistakes and limits** (SC-07, 08, 12). Previous and Next buttons sit above the phone. *(TPM feedback: at narrower widths the list had collapsed into an easy-to-miss dropdown.)*
- Source: `src/prototype/` (scenarios in `scenarios.ts`). Rebuild with `npm run prototype`.

| Scenario | Workflow | Tasks | What triggers it | Expected outcome |
|---|---|---|---|---|
| SC-01 | Join from an invite link | T-01, T-03 | Someone taps the family's invite link for the first time | Inside the group, with a welcome message |
| SC-02 | Type a group code | T-02 | Someone was told the code out loud | The Join screen for that group |
| SC-03 | Join under a name the organiser added | T-04 | A pre-added person opens the invite | Joined as that name; it leaves the dropdown |
| SC-04 | Same name as someone already in the group | T-03, T-05 | A different Alex picks "Alex", gets the PIN wrong, taps "I don't have a PIN yet" | Joins as "Alex B" |
| SC-05 | Sign back in on a new device, using the hint | T-05, S-04 | The browser forgot them; they choose their name and use "Show my hint" | Back in the group |
| SC-06 | Wrong PIN, then too many wrong PINs | T-05, S-02 | A wrong PIN shows the two help buttons; 5 wrong PINs lock the name | Locked for 15 minutes; Sign in disabled |
| SC-13 | Types their name instead of choosing it | T-05 | A returning member chooses "No, I'm new here" and types their own name | "Is that you?" → "Yes, that's me" → PIN → back in |
| SC-07 | PIN typo while joining | T-03 | The two PINs don't match | Error; nothing sent (frame 06) |
| SC-08 | Broken invite link | T-01 | A cut-off or mistyped link | "This invite didn't work" → enter a code (frame 07) |
| SC-09 | Start a new group (approved) | T-06, T-07 | No code; asks for a group; the organiser approves | Moved into the new group |
| SC-10 | Start a new group (declined) | T-06, T-08 | The organiser declines | Declined message; can send a new request |
| SC-12 | Too many attempts from one network | S-03 | 10 failed attempts from one network | Rate-limit alert; Continue disabled |

## 1.7 Tests for this section

These are added to TEST_PLAN.md when the section is approved.

| ID | Test | Type |
|---|---|---|
| UI-01 | Home: entering a valid code opens the Join screen with the group name | E2E |
| UI-02 | Home: an invalid code shows C-ERR-CODE, with focus returned to the box | E2E |
| UI-03 | `/j/<code>` opens the Join screen directly; an already-joined browser goes straight in | E2E |
| UI-04 | Join as a new person → lands on My list with the welcome toast (part of success criterion 2) | E2E |
| UI-05 | Tapping a pre-added name fills it in; joining uses that member | E2E |
| UI-06 | A new person types a name already in the group → "Is that you?"; "Yes, that's me" leads to Enter your PIN | E2E |
| UI-07 | PINs that don't match are caught before sending | E2E |
| UI-08 | Sign back in on a second browser by choosing your own name in the dropdown (part of success criterion 3) | E2E |
| UI-09 | Wrong PIN message; the 5th wrong PIN shows the locked alert with an end time | E2E |
| UI-10 | Request a group → waiting → admin approves → moved in automatically | E2E + API (REQ-01 to REQ-03) |
| UI-11 | Declined request → message → "Send a new request" | E2E + API (REQ-04) |
| UI-12 | Phone width 360 px: no sideways scrolling on any screen in this section | E2E (NFR-1) |
| UI-13 | Every visible text in this section comes from `copy.ts` and matches the IDs above | Unit |
| UI-14 | Keyboard only: every screen can be completed with Tab and Enter; errors are announced | E2E (accessibility) |

---

# MVP build: My list (§3), Everyone (§4), My claims (§5)
*Part of the **MVP** (docs/MVP.md): everything in §3–§5 ships in the first release to prod. Built in one step (G49), then reviewed in the prototype and on dev.*

# My list (§3) — MVP (T-20 to T-28)

| | |
|---|---|
| **Status** | **APPROVED by the TPM (2026-12-02, with prod-push1 decision PP1-1); in build.** Was DRAFT v0.3. Decisions G49–G55 made. G49 decided: this step now also makes **Everyone and My claims real** (feature Sections 2 and 3 together); their final maps are added before building. No code until approved. |
| **From** | The preview screens as reviewed and confirmed in rounds P1–P3 (§2.0a–§2.0c), brief FR-3 and FR-7.1/7.2, glossary B5–B6 and Part D, schema §3.5–§3.7 |
| **Tasks** | T-20 add "this exact item", T-21 add "something like this", T-22 link details, T-23 who can see it, T-24 star, T-25 edit, T-26 remove, T-27 restore, T-28 delete forever. *(T-29 re-add from Last season comes with archive, Section 4.)* |

## 3.0 What this section delivers, and what it doesn't
| In | Not in (and why) |
|---|---|
| Your **real** list, saved on the server: add, edit, star, choose who can see each item, remove (kept until you restore it or delete it forever), restore, delete forever | **Photos** (after v1, B-019) — the preview's "Add a photo" goes away when this ships |
| Link handling: site name shown, picture placeholder until auto-fill | **Auto-fill** of name, price and picture from links (PR-002, needs AR-03 and a spike) |
| *(No automatic deletion: G55. Clean-up comes with group expiry, B-010)* | *(Changed by G49: Everyone and My claims go real **in the same step** — see below)* |
| Prototype scenarios for every step, then dev with the Comment button | **Last season / Re-add** — needs archive (Section 4); the section appears automatically once an archive exists |

## 3.1 Rules for every group screen (GR-9 to GR-14)
Carried over from the reviewed preview so all later sections look and behave the same.
| Rule | What it means |
|---|---|
| **GR-9 Items are blocks** | Each item is its own bordered block: picture spot, **bold name in teal** (a heading; teal since round P5, C4), details, then its actions in a separate strip below (P2-5). **On Everyone and My claims, a tap anywhere on the block opens the item details** (BUG-014, TPM 2026-12-03), except on the block's own links and buttons, which do only their own job. The name stays a button for keyboard and screen-reader users. My list is unchanged (its blocks have Edit). |
| **GR-10 Pop-ups** | Forms (Add / Edit) slide up from the bottom; item details and confirmations sit in the middle (P1-2). Each has a title, Close, and Escape closes it. **Forms don't close on a tap outside them (BUG-013, TPM 2026-12-02, "lock + confirm"):** only Save, the X or Escape closes a form (Add / Edit item, off-list gift, Add people, Set a new PIN), and if anything was typed it first asks **Discard what you typed?** with **Keep editing** (focused) / **Discard** (C-SHEET-02 to 05). Read-only pop-ups (Invite, People, item details) still close on an outside tap. |
| **GR-11 Confirm what can't be undone, or what loses something** | Remove, Delete forever, and (later) stopping a bought claim ask first, with buttons that say exactly what happens (P2-4). |
| **GR-12 Problems** | As GR-3: field problems in red under the field when you leave it or press Save; nothing is sent until they're fixed; server problems shown under the field they're about; anything unexpected as a toast (C-ERR-SERVER). |
| **GR-13 Instant, then saved** | Starring and the like update on screen straight away and save in the background; if saving fails the change is undone with a toast. Moves between groups of items glide (P3-6). |
| **GR-14 Names** | People's names read correctly in the possessive ("Christina & Kids' list", P1-5). |

## 3.2 My list (`/g/<id>`, the default tab)
```
┌────────────────────────────────────┐
│ [Your groups ▾ Christmas List] [Invite] │
│ Signed in as Matt D       People (8)    │
│ My list                   [+ Add item]  │  ← C-LIST-01, C-LIST-02
│ ┌ item block ────────────────────────┐ │
│ │ [pic]  ★ Griddle                    │ │  ← picture spot (C-ITEM-27), bold name
│ │        Something like this ·         │ │  ← C-ITEM-06 · C-LIST-06 / C-LIST-07
│ │        Everyone can see this         │ │
│ │        Describe it… · example.com ↗      │ │
│ ├─────────────────────────────────────┤ │
│ │ [Edit] [Remove]          [★ Really want] │  ← C-LIST-08, C-LIST-09, C-LIST-05
│ └─────────────────────────────────────┘ │
│ ▸ Removed                                 │  ← C-LIST-10; each: Restore, Delete forever
│ ▸ Last season                            │  ← C-LIST-13 (only once an archive exists)
└────────────────────────────────────┘
```
- **Empty list:** C-LIST-03, C-LIST-04 and Add item (first visit after joining lands here, UI_TASK_MAP §5).
- **Order (G52, decided):** starred items first, then newest first. The same order is used for each person's items on Everyone.
- **No claim information, ever** (FR-3.4): nothing on this screen says whether an item is claimed.
- **Nobody else can see it** (G13): if every person an item was shared with has left, it shows C-LIST-27.
- **Loading:** grey placeholder blocks; if the list can't load: C-LIST-25 with Try again (C-LIST-26).

## 3.3 Add item / Edit item (sheet)
| Field | Rules | Wording |
|---|---|---|
| **Type** | "This exact item" (default) or "Something like this", each with its explanation | C-ITEM-05 to 08 |
| **What is it?** | Required, 1–100 characters (G6). **The item's name everywhere** it appears, in every list (G51) | C-ITEM-03, 04, 23 |
| **Link(s)** | **Optional** (G51). Exact: up to **one** link. Something like this: up to **5** ("Add another link"). Must be a full web address (`https://…`; `http://` is accepted, G17). **Shown on every view of the item** (on the item itself in My list, Everyone and My claims, and in its pop-up) as the site name with the address, **clickable** for everyone who can see the item | C-ITEM-09 to 11, 22, 34, 35 |
| **Describe it** | **Optional**, up to 500 characters (G7). **One box** that replaces the preview's separate "Or describe it" and "Notes" (G51); stored as the item's notes. Shown on the item and in its pop-up | C-ITEM-13 (label becomes "Describe it (optional)" when built), C-ITEM-14 |
| **Who can see this?** | Everyone in the group (default), or **only these people**: tick-boxes for joined people other than you (FR-5.8); at least one | C-ITEM-15 to 17, 24, 36 |
| **Really want** | Star (FR-3.5) | C-ITEM-18 |
| **Save** | "Saving…" while sending; toast "Item added" / "Changes saved"; back to My list | C-ITEM-19 to 21, 38 |
| *(Edit only)* | Note that people getting it will see it changed | C-ITEM-25 |

**Edit** opens with the item's current values. If someone else changed it in the meantime (another device), C-ITEM-37 and the latest version are shown.

## 3.4 Remove, restore, delete forever (FR-7.1, FR-7.2)
| Action | Where | Confirmation | Result |
|---|---|---|---|
| **Remove** | Item's action strip | C-LIST-15, C-LIST-16 | Moves to Removed, where it stays until restored or deleted forever (G55); toast C-LIST-20 |
| **Restore** | Removed section | none | Back on the list, at any time; toast C-LIST-21 |
| **Delete forever** | Removed section | C-LIST-17, C-LIST-18 | Gone for good; toast C-LIST-22. Anyone who was getting it keeps a "No longer on [Name's] list" note (C-CLM-11, G53). |
| *What others see* | Everyone, My claims | — | A removed item shows "Removed by [Name]" and can't be picked (C-ALL-06, C-CLM-09, C-CLM-10); a claim on it stays (FR-7.1). |

## 3.5 API and errors
All need the member cookie for the group (M) and the CSRF header for changes. Every change bumps the group's version (refresh, ADR-07). The owner's view never contains claim information (FR-3.4, VIS-01).
| Step | Call | Result | What you see |
|---|---|---|---|
| Open My list | `GET /api/groups/:gid/my-items` | 200: active, removed (with days left) and archived items, each with links, who can see it, star | The list |
| | | 404 (not a member) | Back to Home |
| Save new | `POST /api/groups/:gid/items {title, mode, links[] (0–1 or 0–5), notes?, visibility, visibleTo[], starred}` | 201 | Toast C-ITEM-20 |
| | | 400 `validation` (with the field) | Under that field (C-ITEM-23/24/34/35/36) |
| Save edit | `PATCH /api/items/:id {…same…}` | 200 / 400 / 404 (not yours: same as missing) | Toast C-ITEM-21 / field errors |
| | | 409 `item_changed` (`If-Match` version stale) | C-ITEM-37 and the latest version |
| Star | `PATCH /api/items/:id {starred}` | 200 | Instant; undone with C-ERR-SERVER on failure (GR-13) |
| Remove | `POST /api/items/:id/remove` | 200 / 409 (not on the list) | Toast C-LIST-20 |
| Restore | `POST /api/items/:id/restore` | 200 / 409 `too_late` | Toast C-LIST-21 / C-LIST-28 |
| Delete forever | `DELETE /api/items/:id` (removed items only) | 200 / 409 (not removed) | Toast C-LIST-22 |
| Any | — | offline / unexpected | C-ERR-OFFLINE / C-ERR-SERVER |

## 3.6 Accessibility
Item names are headings (h3) so screen readers can jump between items; the star is a toggle button with "Really want" and its pressed state; tick-boxes for people are real checkboxes with their names; errors are linked to fields (`aria-describedby`) and announced; focus goes to the first field with a problem; every action works by keyboard; 44 px targets; no sideways scroll at 360 px (NFR-1).

## 3.7 Prototype scenarios (added to the clickable prototype, same Smith Family data, GR-8)
| Scenario | Who / how | Expected outcome |
|---|---|---|
| SC-20 | Sam adds a first item, "this exact item" with a link | Item on My list with the site name; "Item added" |
| SC-21 | Sam adds "something like this" with 3 links | Item shows the type; 3 links kept |
| SC-22 | Sam adds an item only Jo and Alex can see | "Only Alex and Jo can see this" |
| SC-23 | Sam stars and unstars items | Starred items move to the top |
| SC-24 | Sam edits an item's title and who can see it | "Changes saved"; new values shown |
| SC-25 | Sam removes an item, then restores it | Removed section, then back on the list |
| SC-26 | Sam deletes a removed item forever | Gone, after the confirmation |
| SC-27 | Sam makes every mistake: no title, bad link, "only these people" with nobody | Each problem shown under its field; nothing saved |

## 3.8 Tests
Existing planned tests ITM-01 to ITM-08 and VIS-01, VIS-02, VIS-09 (TEST_PLAN §2.5, §2.6), plus:
| ID | Test |
|---|---|
| ITM-09 | My list order: starred first, then newest (G52) |
| ITM-10 | Remove → restore at any time; delete forever only from Removed; nothing deleted automatically (G55) |
| ITM-11 | *(Withdrawn by G55: no automatic deletion.)* |
| ITM-12 | Link rules (G51): links optional; exact = at most 1, something like this = at most 5; bad addresses refused (G17); "Describe it" up to 500 characters |
| ITM-13 | Every change bumps the group version |
| UI-25 to UI-30 | Browser: SC-20 to SC-27 end to end on phone and desktop; wording sync (UI-13) |

## 3.9 Decisions needed from the TPM
| # | Point | Recommendation |
|---|---|---|
| G50 | *(Decided)* Freshness | **TPM, 2026-12-02:** your own changes instantly; the latest on every tab switch; others' changes within 5 seconds (brief FR-4.3). |
| G49 | When My list ships for real, what happens to the other tabs? | **Decided by TPM (2026-12-02): all three tabs go real together, in one step (option A).** Saving an item on My list makes it appear straight away on **Everyone** for the people allowed to see it. **My claims** shows what you've chosen to get: an item appears there once you tap "I'll get this"; until then a person's section shows "Nothing yet." and "Add something not on [Name's] list". "I'll get this", Bought, fair share and off-list gifts are built in the same step, so nothing is half-working. No sample data once this ships. |
| G51 | Link and description | **Decided by TPM (2026-12-02):** "What is it?" is the item's name everywhere; the link is **optional** and shown on **every view** of the item (clickable for others); "Or describe it" and "Notes" become **one optional box, "Describe it"**. *(Wording retired when built: C-ITEM-12 "Or describe it", C-ITEM-26 "Add a link or describe it.")* No database change: an item may have no links; `product_links.description` isn't used. |
| G52 | Order of items | **Decided by TPM (2026-12-02): starred first, then newest first**, on My list and for each person on Everyone. No drag-to-reorder in v1. |
| G53 | Remove / restore / delete forever | **Decided by TPM (2026-12-02): all in this step** — Remove, Restore, Delete forever **and what others see** (no automatic deletion, G55): "Removed by [Name]" on an item they're getting, and a "No longer on [Name's] list" note if it's deleted forever. |
| G54 | Typing a price yourself | **Decided by TPM (2026-12-02): backlog (B-020).** |
| G55 | Automatic deletion | **Decided by TPM (2026-12-02): none.** Items persist; Removed items stay until restored or deleted forever; clean-up comes with group expiry (B-010). |

---

# Everyone (§4) — MVP (T-30 to T-34)
| | |
|---|---|
| **Status** | **DRAFT v0.1 for TPM approval** (2026-12-02), with §3 and §5. No code until approved. |
| **From** | Preview rounds P1–P3 as confirmed (§2.0a–§2.0c); brief FR-3.2, FR-3.4, FR-4, FR-5, FR-6 (G45), FR-5.9 (G48); decisions G49–G55 |

## 4.1 Everyone (`/g/<id>/everyone`)
```
┌────────────────────────────────────┐
│ Everyone                                │
│ ┌ Adam ─────────────────────── [⌄] ┐ │  ← one section per joined person except you, A–Z; bold name; Hide/Show items (C-GRP-06/07)
│ │ ┌ item block ─────────────────────┐ │ │
│ │ │ [pic] ★ Wireless headphones       │ │ │  ← name opens the item pop-up (§4.2); starred first, then newest (G52)
│ │ │       bestbuy.com ↗ · Describe it… │ │ │  ← link on every view, clickable (G51)
│ │ ├──────────────────────────────────┤ │ │
│ │ │ [I'll get this]                   │ │ │  ← or "You're getting this" / "Julie is getting this" (greyed) / "Removed by Adam" (greyed)
│ │ └──────────────────────────────────┘ │ │
│ └────────────────────────────────────┘ │
└────────────────────────────────────┘
```
| Rule | Detail | Wording |
|---|---|---|
| **Who's shown** | Every **joined** person except you (FR-5.8), A–Z; sections never disappear, an empty one says so | C-ALL-01, C-ALL-02 |
| **Which items** | Only items you're allowed to see (FR-3.2): "only these people" items are invisible to everyone else, with no hint they exist (VIS-02). Current and removed items; not archived ones (Section 4) | — |
| **Item block** | Bold name, ★, link with site name (clickable), "Describe it" text (G51); **no picture in the list** (P4-2): the picture, or a gift icon, shows in the item pop-up | C-LIST-05 |
| **State line** | Available: **I'll get this**. Yours: **You're getting this**. Someone else's: **[Name] is getting this**, greyed. Removed by the owner: **Removed by [Name]**, greyed, can't be picked (FR-7.1) | C-ALL-03 to 06 |
| **Your off-list gifts** | Gifts you added for this person (FR-5.9) appear in their section **for you only**, marked **Secret item** with a lock and "Only you can see this item" | C-ALL-16, C-ALL-18 |
| **Freshness** | Your own action shows instantly; others' within 5 s; latest on every tab switch (G50) | — |
| **Didn't load** | C-GRP-08 with Try again | C-GRP-08, C-LIST-26 |

## 4.2 Item pop-up (centred; from Everyone, My claims and My list)
The item's picture, or a present-with-bow icon when there is none (P4-2); **whose list** (C-ALL-14); the item type and its meaning (C-ITEM-05 to 08); "Describe it" text; **each link** with its site name and address, clickable (C-ALL-07); note that price and picture come with auto-fill (C-ALL-17); and the same state line / action as the item block. Off-list gifts show C-OFF-02 instead of the type.

## 4.3 "I'll get this" (T-32 to T-34)
1. Tap **I'll get this** → the server checks fair share (**G45**): would you then have **3 or more and 60% or more** of this person's items, and do they have **5 or more** items (current, on their list, that you can see; off-list gifts never count)?
2. **Over the threshold:** "Leave some for others?" — "You'd be getting {mine} of {whose} {total} items. Consider leaving some for others." **Get it anyway** / **Cancel** (C-ALL-08 to 11). A warning, never a block; shown on **every** claim that's over (FR-6.4).
3. **Saved:** "Added to My claims" (C-ALL-13); the block shows "You're getting this"; the item appears in My claims.
4. **Someone was faster** (simultaneous claim, NFR-2): C-ALL-12; the screen refreshes showing who's getting it.
5. **The owner removed it in the meantime:** the refreshed block shows "Removed by [Name]".
- The owner never learns anything about claims on their items, or about fair share (FR-3.4, FR-6.6).

---

# My claims (§5) — MVP (T-35 to T-41)
| | |
|---|---|
| **Status** | **DRAFT v0.1 for TPM approval** (2026-12-02), with §3 and §4. |

## 5.1 My claims (`/g/<id>/claims`)
```
┌────────────────────────────────────┐
│ My claims                               │
│ ┌ For Adam ──────────────────── [⌄] ┐ │  ← every joined person except you, A–Z (FR-5.3, P2-2)
│ │ 3 items · 1 bought                    │ │  ← count stays visible when collapsed (P1-6, P2-6)
│ │ [item: Candle set]       Bought ☐ · I'm not getting this │ │  ← still to buy first
│ │ BOUGHT (1)                            │ │
│ │ [item: Headphones]       Bought ☑ · I'm not getting this │ │  ← bought grouped below; ticking glides it down (P3-3, P3-6)
│ │ + Add something not on Adam's list    │ │  ← FR-5.9, last action in the section
│ │ Leave some for others · You have 3 of 5 items. │ │  ← one line, only when G45 holds
│ └────────────────────────────────────┘ │
│ [note] Old item · No longer on Ben's list  [Dismiss] │  ← tombstones (FR-7.2)
└────────────────────────────────────┘
```
| Rule | Detail | Wording |
|---|---|---|
| **Sections** | Every joined person except you, A–Z, even with nothing claimed ("Nothing yet."); bold "For [Name]" with "n items · m bought"; collapse hides items only | C-CLM-01 to 03, 16 to 18, 23; C-GRP-06/07 |
| **Order inside** | Still to buy first, then "Bought (n)"; each part starred first, then newest | C-CLM-28, 29 |
| **Item block** | Bold name (opens the item pop-up, P2-1; no picture in the list, P4-2), link, "Describe it"; badges **Updated** (with "Got it"), **Removed by [Name]** (with its note), **Not on their list** | C-CLM-06 to 10, C-ALL-16 |
| **Bought** | Switch; only you ever see it (FR-5.5); the item glides to/from the Bought group (reduced motion: instant) | C-CLM-04 |
| **I'm not getting this** | Releases it. If it's **bought** or an **off-list gift**: "Are you sure?" with **Yes, remove from my claimed list for [Name]** / **No, keep as claimed for [Name]** (P2-4); off-list gifts are deleted (C-CLM-21) | C-CLM-05, 15, 19 to 21, 26, 27 |
| **Add something not on [Name's] list** | Form: **What is it?**, **Link** (optional), **Describe it** (optional) — the same fields as items (G51); C-OFF-02 note; saved straight into your claims; only you ever see it; never counts for fair share (FR-5.9). **A lock and "Only you will see it" under the link say so before it's tapped (C1). Its details pop-up has Edit for the giver: name, link and notes (C2, `PATCH /api/offlist/:id`, giver only).** | C-CLM-22, C-CLM-30, C-OFF-01 to 05, C-ITEM-03/04/09/13 |
| **Reminder** | One line at the end of the section while your claims meet G45 | C-CLM-13, 14 |
| **Notes for deleted items** | "No longer on [Name's] list" with Dismiss (FR-7.2) | C-CLM-11, 12 |
| **Not in the MVP** | Purchase details (B-018), photos (B-019), typing a price (B-020) | — |

---

# MVP build: shared API, scenarios and tests (§6) — MVP

## 6.1 API (all need the member cookie for the group; changes need the CSRF header; every change bumps the group version)
| Call | Purpose | Results |
|---|---|---|
| `GET /api/groups/:gid/version` | "Anything changed?" every 5 s while visible (G50) | `{version}` (one row read) |
| `GET /api/groups/:gid/my-items` | My list (§3.5) | — |
| `GET /api/groups/:gid/everyone` | Everyone: per joined person except me, the items I may see, with state: available / mine / taken by [name] / removed; my off-list gifts for them. **Never** claim info about my own items; **never** hidden items | 200 |
| `POST /api/items/:id/claim {acknowledgeFairShare?}` | I'll get this (with fair share, G45) | 201 / 409 `fair_share_warning {mine,total}` / 409 `already_claimed {by}` / 409 `item_removed` / 404 (hidden, own, or missing: same answer, CLM-07/08) |
| `DELETE /api/items/:id/claim` | I'm not getting this (off-list gift: deleted) | 200 |
| `PATCH /api/claims/:id {bought?, seenUpdate?}` | Bought switch; "Got it" on Updated | 200 |
| `GET /api/groups/:gid/my-claims` | My claims: sections, counts, items (still to buy / bought), reminders, tombstones | 200 |
| `POST /api/groups/:gid/offlist {recipientId, title, link?, notes?}` | Add something not on [Name's] list | 201 / 400 / 404 (recipient not a joined member) |
| `DELETE /api/tombstones/:id` | Dismiss a note | 200 |
Plus the My list calls in §3.5. **Schema:** off-list gifts need one new column, `items.private_for_member_id` (migration 0006, DATA_SCHEMA §7a); everything else exists.

## 6.2 Prototype scenarios (Smith Family data, GR-8) — in addition to SC-20 to SC-27
| Scenario | Expected outcome |
|---|---|
| SC-28 Alex sees Sam's items on Everyone, starred first | Order and links as on Sam's list |
| SC-29 Jo can't see an item Sam shared only with Alex | No sign of it for Jo; Alex sees it |
| SC-30 Alex gets an item | "You're getting this"; in Alex's My claims; Jo sees "Alex is getting this"; Sam sees nothing |
| SC-31 Alex and Jo tap the same item at once | One gets it; the other sees "Someone just said they'll get this" |
| SC-32 Alex, already getting 3 of the 6 items on Sam's list Alex can see, picks a 4th | "Leave some for others?" (4 of 6 is over 60%); Cancel keeps it available; Get it anyway saves; one-line reminder in My claims |
| SC-33 Alex marks it bought, then changes their mind | Glides into Bought; "Are you sure?" Yes/No |
| SC-34 Sam edits an item Alex is getting | Alex sees "Updated", taps Got it |
| SC-35 Sam removes, then deletes forever, an item Alex is getting | "Removed by Sam", then a "No longer on Sam's list" note Alex can dismiss |
| SC-36 Alex adds something not on Jo's list | Only Alex sees it; Jo and Sam don't; no fair-share effect *(Jo rather than Grandma: Grandma hasn't joined in the shared data, GR-8, so has no section)* |
| SC-37 Another member's change appears for Alex | Within 5 seconds, and at once on a tab switch (G50) |

## 6.3 Tests (TEST_PLAN)
ITM-01 to ITM-14 (My list), VIS-01 to VIS-10 (what each viewer sees: **success criteria 5 and 6**), CLM-06 to CLM-13 (claims, including simultaneous claims), FS-01 to FS-04 and FS-06/07 (G45), LIF-01 to LIF-03 (remove, restore, delete forever with notes), DSH-01 to DSH-03 (Everyone and version), OFF-01/02 (off-list gifts), plus browser tests UI-25 onwards for SC-20 to SC-37.

## 6.4 What happens to the preview
When this ships, the preview screens and sample data are removed: all three tabs show only what people have actually added (G49). The preview-only features not in the MVP (purchase details, photos) go with them; they're kept in the backlog (B-018, B-019).

---

# prod-push1 additions (§7): set-up, sign out, PIN reset — APPROVED, built

| | |
|---|---|
| **Status** | **APPROVED by the TPM and built (2026-12-02)**: S-1 to S-3 decided. Tests and prototype scenarios below. |
| **From** | TPM, 2026-12-02: set-up changes (a) and (b); B-023 split (Sign out and an in-app PIN-reset request in the MVP; Change my PIN after). RELEASES.md PP1-5, PP1-7. |
| **MVP sign-in rule (TPM)** | Open the link or enter the group code → choose your name from the list (or add it) → create a PIN. A forgotten PIN is a request to the admin. |

## 7.1 (a) The group code is given when you ask for a group
| Step | What happens | Wording |
|---|---|---|
| 1 | Start a new group, as today (group name, currency, your name, PIN, hint) → Send request | C-NEW-01 to 09 |
| 2 | **The server creates the group code now** and keeps it for this request (no group exists yet). | — |
| 3 | The **Waiting** screen shows the code large, with **Copy code**, and asks you to save it with your PIN | C-SET-01 to 04 |
| 4 | Still on that screen when it's approved: you're moved in automatically, as today. | C-NEW-20 |
| 5 | **Closed it, or on another device:** later, open the app, enter the code, choose your name, enter your PIN. Before approval, the code says the group is waiting (S-1). | C-SET-05 |
| 6 | Declined: the code never works; "Your request wasn't approved" as today. | C-NEW-15, 16 |

**Wording (new):**
| ID | Element | Text |
|---|---|---|
| C-SET-01 | Label above the code | Your group code |
| C-SET-02 | Button | Copy code |
| C-SET-03 | Toast | Code copied |
| C-SET-04 | Note under the code | Save this code and your PIN. When your group is approved, open the app, enter this code, choose your name and enter your PIN. We can't send you a message, so check back later. |
| C-SET-05 | Home / invite link, code of a group still waiting for approval (S-1) | This group is waiting for approval. Try again later. |
| C-NEW-12 | *(changed, §7.1)* Waiting screen note | You can close this page. If you stay, we'll move you in as soon as it's approved. |

**Server and data:** migration 0007 adds `group_requests.reserved_group_code` (8 characters, unique). The code is drawn so it matches no group and no other reserved code; `request.approve` creates the group **with that code**. A declined request's code is never reused. The requester's browser sees the code only through its own request (request cookie, as today).

## 7.2 (b) The person who created the group adds names, then shares the link
| Step | What happens | Wording |
|---|---|---|
| 1 | **Who:** only the group's creator (the approved requester). Groups the admin made: names are added through the admin protocol, as today. | — |
| 2 | **When:** the first time the creator opens the group while nobody else is in it, a sheet asks "Add the people in your group?". Also any time from a **+** next to **People** at the top of My list (creator only). | C-SET-10 to 12 |
| 3 | **Form:** 5 name boxes, **Add more** (5 more each time), **Next**. Empty boxes are ignored. Each name: same rules as "Your name" (1–30 characters). | C-SET-13 to 16 |
| 4 | **Problems,** under the box: a name already in the group, or typed twice. Nothing is saved until fixed. | C-SET-17, 18 |
| 5 | **Next** saves the names as **"Not joined yet"** and opens **Share the link**: the invite link with **Copy link** (and Share on phones). **Not now** closes the sheet and doesn't ask again on this device. | C-SET-19, 20; C-INV-03 to 05 |
| 6 | Someone opens the link → chooses their name in "Have you already been added?" → creates their own PIN (Join, steps 5+ today). | C-JOIN-07 |

Prod joining rule (G47) still holds: names are added **not joined**; every person creates their own PIN.

**Wording (new):**
| ID | Element | Text |
|---|---|---|
| C-SET-10 | Sheet title | Add the people in your group? |
| C-SET-11 | Intro | Add the names of the people you'll invite. They'll pick their name when they open your link, then make their own PIN. |
| C-SET-12 | Button next to People (creator only), label for screen readers | Add people |
| C-SET-13 | Box label | Name {n} |
| C-SET-14 | Button | Add more |
| C-SET-15 | Button | Next |
| C-SET-16 | Button | Not now |
| C-SET-17 | Error | {name} is already in this group. |
| C-SET-18 | Error | You've typed {name} twice. |
| C-SET-19 | Title after Next | Share the link |
| C-SET-20 | Toast after Next | Added {n} people. Share the link so they can join. |

**Server:** `POST /api/groups/:gid/people {names[]}` — creator only (anyone else: 404); up to 20 names per save; each checked with the display-name rules; refused with the box's index if taken or repeated; saved as pending members (`added_by = 'admin'`, meaning "added by an organiser"); bumps the group version.

## 7.3 Sign out of this group on this device (B-023)
| Step | What happens | Wording |
|---|---|---|
| 1 | **People** sheet → **Sign out of {groupName} on this device** | C-OUT-01 |
| 2 | Confirmation: what you'll need to get back in, **showing the group code** | C-OUT-02 to 04 |
| 3 | **Sign out**: this browser's sign-in for this group is cancelled (server) and its cookie removed; other devices stay signed in. You land on Home (or your next group). | C-OUT-05 |

| ID | Element | Text |
|---|---|---|
| C-OUT-01 | Button in People | Sign out of {groupName} on this device |
| C-OUT-02 | Question title | Sign out of {groupName}? |
| C-OUT-03 | Question body | To get back in, you'll need the group code {code} and your PIN. |
| C-OUT-04 | Button (with C-LIST-19 Cancel) | Sign out |
| C-OUT-05 | Toast | Signed out of {groupName} |

**Server:** `POST /api/groups/:gid/sign-out` revokes this browser's token only and clears its cookie.

## 7.4 Forgotten PIN: two ways, no email or text (B-023, S-2 decided: A + B)
**The rule (TPM):** nobody who merely has the group code may reset someone else's PIN. Email or link recovery is logged as a top-priority security item for after the MVP (B-027): it needs Workers Paid, a domain of our own for sending, and collecting email addresses, which changes NFR-5/NFR-6.

### A. Set a new PIN from a device where you're still signed in
| Step | What happens | Wording |
|---|---|---|
| 1 | On a phone or computer still signed in to the group: **People → Set a new PIN** | C-RST-10 |
| 2 | Create a new PIN (twice), optional new hint. The old PIN isn't asked for (it's the one forgotten); being signed in on this device is the proof. | C-JOIN-10, 13, 26 |
| 3 | Saved: the new PIN works everywhere at once; other devices stay signed in. | C-RST-11 |
Risk noted: someone using a shared device that's still signed in could set a new PIN. Sign out (§7.3) is the protection for shared devices.

**Server:** `POST /api/groups/:gid/pin {pin, pinHint?}` with the member cookie and CSRF header; same PIN and hint rules as joining; clears any lock.

| ID | Element | Text |
|---|---|---|
| C-RST-10 | Button in People | Set a new PIN |
| C-RST-11 | Toast | New PIN saved. Use it next time you sign in on another device. |

### B. Ask the admin, from the new device (when no signed-in device is left)
| Step | What happens | Wording |
|---|---|---|
| 1 | Join → choose your name → wrong PIN → **I can't remember my PIN** (today: shows the hint and "ask the organiser") → new button **Ask for a PIN reset** | C-RST-01 |
| 2 | Sent: "Request sent…". The request is tied to **this browser** (S-2). Asking again later just says it's already sent. The admin checks with the person (outside the app) before approving. | C-RST-02, 03 |
| 3 | **Admin:** `npm run admin -- requests` lists it (group, name, when). Approve = the existing `member.resetPin` (plan → approval card → apply), which also closes the request; or `pinreset.decline`. | Admin protocol 1.3 |
| 4 | Back on the Join screen, choosing their name: **Create a new PIN** (twice). **Only the browser that asked can set it** (S-2); any other browser still gets "That PIN didn't match". | C-RST-04, C-REC-11 |
| 5 | If declined, or the admin resets by phone instead, the person is told on their next visit. | C-RST-05 |

| ID | Element | Text |
|---|---|---|
| C-RST-01 | Button | Ask for a PIN reset |
| C-RST-02 | Message after sending | Request sent. The organiser will reset your PIN. Come back here later, choose your name and create a new PIN. |
| C-RST-03 | Already asked | You've already asked. The organiser will reset your PIN soon. |
| C-RST-04 | After the reset, on this device | Your PIN was reset. Create a new PIN. |
| C-RST-05 | Request declined | Your PIN reset wasn't approved. Contact the organiser. |

**Server and data:** migration 0008 `pin_reset_requests` (member, group, browser token hash, status, created, decided). `POST /api/pin-reset-requests {code, displayName}` uses the same code checks and rate limits as sign-in (one open request per name). Admin protocol 1.3: `requests` lists PIN resets; `member.resetPin` closes an open request for that person; `pinreset.decline`.

## 7.5 Decisions needed
| # | Question | Recommendation |
|---|---|---|
| S-1 | Before approval, what does the code say? | **TPM, 2026-12-02: "This group is waiting for approval. Try again later."** (C-SET-05) |
| S-2 | How is a forgotten PIN reset without letting someone with the code take over a name? | **TPM, 2026-12-02: A + B** (§7.4): A, set a new PIN from a device still signed in; B, an admin-approved request tied to the asking device. Email or link recovery: B-027, top priority after the MVP. |
| S-3 | Can the creator remove a name they added by mistake? | **TPM, 2026-12-02: no, admin only for the MVP**; refine later (B-028). |

## 7.6 Tests and scenarios (planned)
API (`test/api/account.test.ts`, all passing): SET-01 to SET-05, PPL-01 to PPL-04 (with PPL-06 inside PPL-02), OUT-01 to OUT-03, RST-01 to RST-10; RST-05/06 checked against a deliberate break. Browser (`test/e2e/setup.spec.ts`): UI-32 to UI-36. Prototype: SC-38 ask for a group and save its code; SC-39 the code before approval; SC-40 add the people, then share the link; SC-41 sign out; SC-42 set a new PIN while signed in; SC-43 ask for a PIN reset (walkthroughs PROTO-38 to PROTO-43). *(SC-39 and SC-40 use their own group, "Lee's Friends" with code FRND-2345, because the shared Smith Family was made by the admin and has no creator; an exception to GR-8.)*

---

# Sections 2–4: Inside a group, as PREVIEW screens (T-10 to T-40) — RETIRED 2026-12-02

> **Replaced by the real My list, Everyone and My claims (§3–§6).** Kept as the record of review rounds P1–P4 and the preview wording. Preview-only features not in the MVP (photos B-019, purchase details B-018, Last season until archive B-021) are no longer on screen; the preview code is in git history (commit `9343e7e` and earlier).

## 2.0 What these are *(TPM, 2026-12-01)*
The TPM chose to review the rest of the workflow **on the real dev app** first: walkable placeholder screens for every step of the task map (UI_TASK_MAP §3.2–§3.4 and §5), commented on with the **Comment** button (DEV_REVIEW.md). Comments then drive these maps and the wording below, the same way prototype flags did for Section 1. The full loop still applies to each feature when it's built for real: these maps, TPM approval, build with tests, prototype scenarios, dev.

**What's real and what's preview:**
| Part | State |
|---|---|
| Group switcher, Invite (with the group's real invite link), People (the group's real members), the three tabs | **Real** (`GET /api/groups/:id/members`, G19) |
| Items, claims, "bought", removals, Last season, notes for removed items | **Preview data in this browser only** (`src/web/preview/store.ts`), seeded with *Sample:* items for up to four of the real members. Nothing is sent to the server. **Reset preview** starts again. |
| Rules shown | Follow the brief: owners never see claims on their own items (FR-3.4); "only these people" items aren't shown to anyone else (FR-3.2); only joined people can be chosen (FR-5.8); fair share by the G45 threshold (5+ items, and 3+ and 60%+ of them yours) (FR-6.3); Removed keeps items until restored or deleted forever (FR-7.1, G55); deleting forever leaves claimers a note (FR-7.2). |

**Screens and addresses** (each is a separate screen for comments):
| Screen | Address | Tasks |
|---|---|---|
| My list (default tab; empty state, items, Removed, Last season) | `/g/<id>` | T-20 to T-29 |
| Add item / Edit item (sheet, with Add a photo) | `/g/<id>?sheet=add`, `?sheet=edit&item=…` | T-20 to T-25, T-43 |
| Remove and Delete forever (confirmations) | over My list | T-26, T-28 |
| Everyone (one card per joined person) | `/g/<id>/everyone` | T-30, T-12 |
| Item details (centred pop-up) | `/g/<id>/everyone?sheet=item&item=…` | T-31 |
| "Leave some for others?" (confirmation) | over Everyone | T-33 |
| Someone was faster (message) | on Everyone | T-34 |
| My claims (a section for every person: count, items, bought and details, updated, removed by owner, add an off-list gift, one-line reminder; notes for deleted items) | `/g/<id>/claims` | T-35 to T-42 |
| Item details from My claims (pop-up) | `/g/<id>/claims?sheet=item&item=…` | T-31 |
| Off-list gift, Purchase details (pop-ups) | over My claims | T-41, T-42 |
| Invite (sheet) | `?sheet=invite` on any tab | T-11 |
| People (sheet) | `?sheet=people` on any tab | T-12 |
| Group switcher (phone's own picker, GR-4), with "Join another group" | top of every tab | T-10, T-13 |

**Sample lists** (after **Reset preview**, round P3): every person has 2–6 sample items, with sample photos on some, working store-search links, both item types, several links, description-only items and an "only these people" item. **Sample states seeded** so every step can be seen: one person with 5 items, 2 of them yours, so the next pick reaches the fair-share threshold; a starred item; a "something like this" item with two links; an item someone else is getting; an item you're getting and have bought; an item you're getting that its owner changed ("Updated"); an item whose owner removed it; a note for an item deleted for good; an item where someone is faster than you (T-34); one of your own items under Last season. Fair-share warnings and the one-line My claims reminder appear wherever the G45 rule says so. **My claims** has a section for every person, ending with "Add something not on [Name's] list" (PR-008); item details open from Everyone and My claims; Add item has "Add a photo" (PR-010); Bought has "Add details" (PR-009).

## 2.0a TPM review round P1 (comments on dev, 2026-12-01): changes made
| # | Comment (screen) | Change |
|---|---|---|
| P1-1 | My list: "This should pull in a reference picture/thumbnail from at least one of the items." | A picture spot on every item in My list and in item details. The real picture comes from the link once auto-fill is built (PR-002); until then it shows "Picture from the link" (C-ITEM-27). |
| P1-2 | Item details (global): show a centred pop-up with more details | Item details is now a **centred dialog**: picture, whose list, the item type with its explanation, description, notes, each link with its site name, and a note that price and picture come with auto-fill (C-ALL-17). |
| P1-3 | Everyone: "add an item not in their list" to track purchases for someone, with "[Name] will not see this item in their list. Only you can see it." | **New candidate feature PR-008, off-list gifts:** "Add something not on their list" on each person's card. Only the giver sees it (on that person's card, marked "Not on their list", and in My claims). It never counts for fair share. Wording kept as given, with "on their list". |
| P1-4 | My claims: after Bought, "add details": URL, where bought, order number, amount spent | **New candidate feature PR-009, purchase details:** "Add details" / "Edit details" after Bought opens a centred form; only the claimer sees it; a summary line shows under the item ("Bought at … · $24.99 · Order …"). |
| P1-5 | My claims: "No longer on Christina & Kids's list" — is this correct? | **Yes, the behaviour is correct:** when an owner deletes an item for good that you were getting, you keep this note (FR-7.2) so you know, in case you'd already bought it; Dismiss clears it. It's sample data here. **The grammar wasn't:** names ending in "s" now read "Christina & Kids' list" everywhere (`{whose}`). |
| P1-6 | My claims: show a total count by each person's name | "For Adam · 2 items · 1 bought" (C-CLM-16 to 18). |
| P1-7 | My claims: move the "Leave some for others?" warning below the person's last item | Moved below the items. |
| P1-8 | My claims: confirm before "I'm not getting this" on something marked Bought | Asks first: "Stop getting "…"?" (C-CLM-19, 20). Off-list gifts always ask, because stopping deletes them (C-CLM-21). |

## 2.0b TPM review round P2 (re-checks and new comments, 2026-12-02): changes made
Of round P1, the TPM confirmed 4 and re-opened 4; 3 new comments were added. Decisions in this round: off-list gifts move to My claims for every person; the fair-share reminder becomes one line; **new fair-share threshold (G45)**.

| # | Comment | Change |
|---|---|---|
| P2-1 | Re-opened P1-2: items tapped in **My claims** must open the owner's entry (to reach links and buy) | Item names in My claims open the same centred item pop-up as on Everyone. |
| P2-2 | Re-opened P1-3 and new comment: "Add something not on their list" belongs in **My claims**, the bottom-most action in each person's section | Moved from Everyone to My claims. **Every person now has a section in My claims** (with "Nothing yet." if you aren't getting them anything), so an off-list gift can be added for anyone (TPM decision). Wording: "Add something not on [Name's] list". |
| P2-3 | Re-opened P1-7: the reminder was still under the name | The live code already had it below the items (P1); the TPM's tab most likely still had the page from before that deploy. Now it's the **very last line** of each section, below the add option, and **one line** (TPM decision): "Leave some for others · You have 3 of 5 items." |
| P2-4 | Re-opened P1-8: explicit "Are you sure?" choices | Title "Are you sure?"; buttons **"Yes, remove from my claimed list for [Name]"** and **"No, keep as claimed for [Name]"** (C-CLM-19, 26, 27). |
| P2-5 | Item names more prominent everywhere; clearer separation between items and their actions | Each item is its own bordered block (shadcn card pattern): a larger, bold name (still a heading), details, then its actions in a separate strip. Everyone, My list and My claims. |
| P2-6 | Person's names more prominent; collapse/expand that hides only the items | Larger, bold names, with a collapse control beside the name (Hide items / Show items). The name and its count stay visible. Applied in My claims and on Everyone. |
| P2-7 | (TPM decision) Fair-share threshold | Warning on "I'll get this" and the My claims reminder only when the person has **5 or more items** and you'd have **3 or more and 60% or more** of them (G45). Replaces FR-6.3's "waiting givers" rule. Samples: one person now has 5 items, 2 of them yours, so the next one triggers it. **Reset preview** to see the new samples. |
| P2-8 | Add item: "add a photo" from the camera roll or computer | **New candidate feature PR-010:** "Add a photo" in the add/edit form (phones offer camera or photo library; computers a file picker), with Change photo and Remove photo. The photo replaces the link picture on the item and in its pop-up. Preview: shrunk to a small JPEG and kept in the browser only. |
| P2-9 | Purchase details: example text, not real text to delete | The link box no longer starts filled with the item's link; all boxes start empty with example text as placeholders (C-BUY-14 to 16). |

## 2.0e TPM review round P5 (comments on dev, 2026-12-05): changes made
Decisions taken one by one with the TPM on 2026-12-05. C1–C4 change the app (next prod push); C5–C6 change only the dev Comment tool (never on prod).
| # | Comment | Change |
|---|---|---|
| C1 | My claims: show that "Add something not on X's list" is private before it's tapped | First a lock line under the link; **re-opened by the TPM:** the link now reads **"Add secret item for {name} (only visible to you)"** and the lock line is gone. The TPM chose to name the feature "secret item" everywhere: form "Secret item for {name}", edit "Edit secret item for {name}", tag "Secret item". |
| C2 | Item pop-up: an off-list gift you added should be editable | **Re-opened ("correct; also add 'only you can see this item'"):** a lock and **"Only you can see this item"** (C-ALL-18) on the secret item's block in Everyone and My claims (TPM's choice). The pop-up has **Edit** (C-LIST-08) for the giver: name, link and notes in the same form (title C-OFF-04, toast C-OFF-05). Server: `PATCH /api/offlist/:id`, giver only (404 for everyone else), no group refresh. Removing stays on My claims. |
| C3 | Item pop-up: the empty picture spot takes too much room | No big box: a **40 px gift icon** beside "On X's list". A real picture (photos B-019, link pictures PR-002) gets the full-width spot. |
| C4 | Item names should stand out more, light and dark | TPM chose **A: item names in the app's teal** (`--primary`) on My list, Everyone and My claims, same font and size (options A/B/C compared on the real screen). GR-9. |
| C5 | Tester light/dark switch | A round switch **left of the Comment button** (dev only): Device → Light → Dark, remembered in this browser. DEV_REVIEW.md. |
| C6 | The Comment panel covers the middle of the site | On screens 1200 px and wider, the comment panel and Review changes sit **down the right edge**, beside the app; phones keep the bottom sheet. DEV_REVIEW.md. |
Tests: OFF-03 (server, proven by breaking the giver check), UI-39 to UI-41 (in UI-27/UI-28), REV-12, REV-13.

## 2.0d TPM review round P4 (comments on dev after the brand theme G57, 2026-12-02): changes made
| # | Comment / request | Change |
|---|---|---|
| P4-1 | Everyone (whole app): "Increase the border contrast around items so it more clearly delineates between different items; consider a small design element on the left" | Every item block (My list, Everyone, My claims) has a stronger edge and a **4 px teal bar on its left side** (GR-9). |
| P4-2 | My claims and Everyone: remove the thumbnail from items in the list; show the picture only in the item pop-up if there is one, otherwise a present with a bow like on My list | Items on **Everyone and My claims** show no picture spot. The **item pop-up** shows the photo when there is one, otherwise a teal **gift icon** (decorative). My list keeps its picture spot. |
| P4-3 | My claims: "Update all names to larger font size" | Made 24 px, then **re-opened by the TPM: "revert back to previous size, changed mind"**. Names are back to 20 px on My claims and Everyone. |
| P4-4 | My list: remove "Last season" for now (in the backlog), but preserve the logic | The section is hidden behind a switch (`SHOW_LAST_SEASON = false`); the sample data and Re-add logic are kept and come back with archive (Section 4, MVP-Q1 / B-021). |
Tests: GRP-06 updated (off-list photo now in the pop-up, not the list); GRP-01 updated (Last season hidden); new GRP-07.

## 2.0c TPM review round P3 (2026-12-02): changes made
| # | Comment / request | Change |
|---|---|---|
| P3-1 | Off-list gift: add the photo option, same rules as elsewhere | One shared photo control (`PhotoField`) in Add/Edit item **and** the off-list form: pictures only, shrunk, Change / Remove. |
| P3-2 | Remove the "Add a photo" heading everywhere | Heading removed; the button reads "Add a photo", then "Change photo". |
| P3-3 | My claims: claimed at the top, bought grouped below, per person; Bought moves an item down | Each person's section lists items still to buy first, then a "Bought (n)" sub-heading with the bought ones (C-CLM-28, 29). |
| P3-6 | Re-opened P3-3: "ease the transition while the tiles are moving from one group to another" | Ticking or unticking Bought now **glides**: the item slides into its new group and the others close the gap (380 ms, FLIP animation; the switch responds instantly). Devices set to reduce motion get the instant move. |
| P3-4 | (TPM request) Make it easy to check whether comments were resolved adequately | **Review changes** in the comment tool: a walkthrough of every comment waiting for a re-check that takes you to its screen (reopening its pop-up), points at the element, and shows your comment and the resolution, with Confirmed / Still not right / Show me again / Skip. "Show me" on each comment too. Comments now keep which pop-up and item they were on. (DEV_REVIEW.md §3.) |
| P3-5 | (TPM request) Sample lists for every test user, with photo placeholders and links | Every person gets a sample list (2–6 items): sample photos (generated, labelled "Sample photo") on some, none on others, working links to real store search pages (Amazon, Target, REI, Etsy, Best Buy), both item types, several links, description-only items, an "only these people" item, starred items. Thumbnails now show on Everyone and My claims too. **Reset preview** to load them. |

## 2.1 Wording (placeholder, for comments)
Uses the recommended L-labels (UI_TASK_MAP §6). Every text has a C- ID, as in Section 1; UI-13 keeps this table and `copy.ts` identical. `{whose}` is a name in its possessive form ("Adam's", "Christina & Kids'").

### Group screen frame (T-10 to T-13)
| ID | Element | Text |
|---|---|---|
| C-GRP-01 | Under the group switcher | Signed in as {name} |
| C-GRP-02 | Group switcher label (phone's own picker, GR-4) | Your groups |
| C-GRP-03 | Switcher option / button | Join another group |
| C-GRP-04 | Top bar button | Invite |
| C-GRP-05 | Top bar button: who's in the group ({n} people) | People ({n}) |
| C-NAV-01 | Tab (L5) | Everyone |
| C-NAV-02 | Tab (L6) | My list |
| C-NAV-03 | Tab (L4) | My claims |
| C-PREV-01 | Preview banner | Preview: sample screens. Nothing here is saved to the server. Use Comment to say what should change. |
| C-PREV-02 | Preview banner button | Reset preview |
| C-PREV-03 | Toast after reset | Preview reset |
| C-SHEET-01 | Close button on every sheet | Close |
| C-SHEET-02 | Discard check title, when closing a form with something typed (BUG-013) | Discard what you typed? |
| C-SHEET-03 | Discard check text | It hasn't been saved yet. |
| C-SHEET-04 | Discard check: keep the form open (focused first) | Keep editing |
| C-SHEET-05 | Discard check: close and lose what was typed | Discard |
| C-GRP-06 | Collapse a person's items (header stays) | Hide items |
| C-GRP-07 | Expand a person's items | Show items |

### Invite and people (T-11, T-12)
| ID | Element | Text |
|---|---|---|
| C-INV-01 | Sheet title | Invite people |
| C-INV-02 | Body | Share this link. Anyone who opens it can join {groupName}. |
| C-INV-03 | Button (phone's share menu) | Share link |
| C-INV-04 | Button | Copy link |
| C-INV-05 | Toast | Link copied |
| C-PPL-01 | Sheet title | Who's in {groupName} |
| C-PPL-02 | After your own name | (you) |
| C-PPL-03 | Badge for someone added who hasn't joined (L17) | Not joined yet |

### My list (T-20 to T-29)
| ID | Element | Text |
|---|---|---|
| C-LIST-01 | Tab title | My list |
| C-LIST-02 | Button | Add item |
| C-LIST-03 | Empty state title | Nothing on your list yet |
| C-LIST-04 | Empty state body | Add the first thing you'd like. You choose who can see each item. |
| C-LIST-05 | Star label (L10) | Really want |
| C-LIST-06 | Who can see it: everyone | Everyone can see this |
| C-LIST-07 | Who can see it: some people | Only {names} can see this |
| C-LIST-08 | Button | Edit |
| C-LIST-09 | Button (L11) | Remove |
| C-LIST-10 | Section (L11; G55: no time limit) | Removed (you can restore these any time) |
| C-LIST-11 | Button | Restore |
| C-LIST-12 | Button (L12) | Delete forever |
| C-LIST-13 | Section (L13) | Last season |
| C-LIST-14 | Button | Re-add to my list |
| C-LIST-15 | Confirm title | Remove "{title}"? |
| C-LIST-16 | Confirm body | It moves to Removed, where you can restore it any time. If someone is already getting it, they'll see it was removed. |
| C-LIST-17 | Confirm title | Delete "{title}" forever? |
| C-LIST-18 | Confirm body | This can't be undone. Anyone who was getting it keeps a note that it's no longer on your list. |
| C-LIST-19 | Confirm button | Cancel |
| C-LIST-20 | Toast | Item removed |
| C-LIST-21 | Toast | Item restored |
| C-LIST-22 | Toast | Deleted forever |
| C-LIST-23 | Toast | Added back to your list |

### Add or edit an item (T-20 to T-25)
| ID | Element | Text |
|---|---|---|
| C-ITEM-01 | Sheet title | Add item |
| C-ITEM-02 | Sheet title | Edit item |
| C-ITEM-03 | Title label | What is it? |
| C-ITEM-04 | Title placeholder | e.g. Camera |
| C-ITEM-05 | Mode (L7) | This exact item |
| C-ITEM-06 | Mode (L8) | Something like this |
| C-ITEM-07 | Mode helper | Get me this specific product. |
| C-ITEM-08 | Mode helper | Pick one you like. Here are some examples. |
| C-ITEM-09 | Link label (exact item) | Link to the product |
| C-ITEM-10 | Links label (something like this) | Example links (up to 5) |
| C-ITEM-11 | Button | Add another link |
| C-ITEM-12 | Description label | Or describe it |
| C-ITEM-13 | "Describe it" label (G51: one box replaces "Or describe it" and "Notes") | Describe it (optional) |
| C-ITEM-14 | Notes placeholder | e.g. size M, any colour but pink |
| C-ITEM-15 | Visibility label | Who can see this? |
| C-ITEM-16 | Visibility option | Everyone in the group |
| C-ITEM-17 | Visibility option | Only these people |
| C-ITEM-18 | Star checkbox | Mark as Really want |
| C-ITEM-19 | Button | Save |
| C-ITEM-20 | Toast | Item added |
| C-ITEM-21 | Toast | Changes saved |
| C-ITEM-22 | Auto-fill note (PR-002) | Details like the name, price and picture will be filled in from the link after you save. |
| C-ITEM-23 | Error: no title | Enter what it is. |
| C-ITEM-24 | Error: nobody chosen | Choose at least one person. |
| C-ITEM-25 | Edit note (FR-5.7) | People who are getting this will see that you changed it. |
| C-ITEM-26 | Error: no link or description | Add a link or describe it. |
| C-ITEM-27 | Picture placeholder (until auto-fill, PR-002) | Picture from the link |
| C-ITEM-28 | Photo label and button (PR-010) | Add a photo |
| C-ITEM-29 | Photo helper | From your camera, photos or computer. It's shown instead of the picture from the link. |
| C-ITEM-30 | Photo description for screen readers | Photo of {title} |
| C-ITEM-31 | Toast: not a usable picture | That file isn't a picture we can use. Try a JPEG or PNG. |
| C-ITEM-32 | Button when a photo is set | Change photo |
| C-ITEM-33 | Button | Remove photo |

### Everyone (T-30 to T-34)
| ID | Element | Text |
|---|---|---|
| C-ALL-01 | Tab title | Everyone |
| C-ALL-02 | A person with no visible items ({whose} = possessive, e.g. "Christina & Kids'") | Nothing on {whose} list yet. |
| C-ALL-03 | Button (L1) | I'll get this |
| C-ALL-04 | Someone else is getting it (L2) | {name} is getting this |
| C-ALL-05 | You're getting it | You're getting this |
| C-ALL-06 | Item the owner removed (greyed) | Removed by {name} |
| C-ALL-07 | Button in item details | Open link |
| C-ALL-08 | Fair-share warning title (L18) | Leave some for others? |
| C-ALL-09 | Fair-share warning body (FR-6.4) | You'd be getting {mine} of {whose} {total} items. Consider leaving some for others. |
| C-ALL-10 | Fair-share button | Get it anyway |
| C-ALL-11 | Fair-share button | Cancel |
| C-ALL-12 | Someone was faster (T-34) | Someone just said they'll get this. The list has been updated. |
| C-ALL-13 | Toast | Added to My claims |
| C-ALL-14 | Details: whose list | On {whose} list |
| C-ALL-16 | Badge on an off-list gift ("secret item" since round P5) | Secret item |
| C-ALL-18 | On a secret item's block in Everyone and My claims, with a lock (round P5, C2) | Only you can see this item |
| C-ALL-17 | Item details: picture placeholder caption (PR-002) | Price, picture and details will come from the link once auto-fill is built. |

### My claims (T-35 to T-40)
| ID | Element | Text |
|---|---|---|
| C-CLM-01 | Tab title | My claims |
| C-CLM-02 | Empty state | You're not getting anything yet. Find something on Everyone. |
| C-CLM-03 | Group heading | For {name} |
| C-CLM-04 | Switch (L9; only you see it) | Bought |
| C-CLM-05 | Button (L3) | I'm not getting this |
| C-CLM-06 | Badge | Updated |
| C-CLM-07 | Updated note | {name} changed this since you picked it. |
| C-CLM-08 | Button: seen the change | Got it |
| C-CLM-09 | Badge | Removed by {name} |
| C-CLM-10 | Removed note | {name} removed this from their list. Keep it if you've already bought it. |
| C-CLM-11 | Tombstone (FR-7.2) | No longer on {whose} list |
| C-CLM-12 | Button | Dismiss |
| C-CLM-13 | Reminder, one line with C-CLM-14 (FR-6.5, G45) | Leave some for others |
| C-CLM-14 | Reminder detail (short, so the line fits a phone) | You have {mine} of {total} items. |
| C-CLM-15 | Toast | You're not getting this any more |
| C-CLM-16 | Count next to the name (one) | {n} item |
| C-CLM-17 | Count next to the name (several) | {n} items |
| C-CLM-18 | Count next to the name | {n} bought |
| C-CLM-19 | Confirm title (bought, or an off-list gift) | Are you sure? |
| C-CLM-20 | Confirm body (on their list) | You've marked this as bought. If you stop getting it, it goes back on {whose} list for someone else to pick. |
| C-CLM-21 | Confirm body (off-list gift) | This isn't on {whose} list, so it will be deleted. |
| C-CLM-22 | Last thing in each person's section (PR-008; reworded by the TPM in round P5, C1) | Add secret item for {name} (only visible to you) |
| C-CLM-23 | A person you're not getting anything for yet | Nothing yet. |
| C-CLM-26 | Confirm: yes | Yes, remove from my claimed list for {name} |
| C-CLM-27 | Confirm: no | No, keep as claimed for {name} |
| C-CLM-28 | Sub-heading over the bought items, below the claimed ones (P3-3) | Bought ({n}) |
| C-CLM-29 | Name of the not-yet-bought group (for screen readers) | Still to buy |

### Off-list gifts (PR-008, TPM comment)
| ID | Element | Text |
|---|---|---|
| C-OFF-01 | Dialog title | Secret item for {name} |
| C-OFF-02 | Note (TPM wording) | {name} will not see this item on their list. Only you can see it. |
| C-OFF-03 | Toast | Added. Only you can see it. |
| C-OFF-04 | Title of the form when the giver edits a secret item from its details pop-up (Edit, C-LIST-08; dev comment C2) | Edit secret item for {name} |
| C-OFF-05 | Toast after saving an edit | Saved. Only you can see it. |

### Purchase details (PR-009, TPM comment)
| ID | Element | Text |
|---|---|---|
| C-BUY-01 | Button after Bought | Add details |
| C-BUY-02 | Button when details exist | Edit details |
| C-BUY-03 | Dialog title | Purchase details |
| C-BUY-04 | Field | Link to what you bought |
| C-BUY-05 | Field | Where you bought it |
| C-BUY-06 | Placeholder | e.g. a store or website |
| C-BUY-07 | Field | Order or confirmation number |
| C-BUY-08 | Field ({currency} = the group's currency) | Amount spent ({currency}) |
| C-BUY-09 | Note | Only you can see these details. |
| C-BUY-10 | Toast | Details saved |
| C-BUY-11 | Error: amount | Enter an amount like 24.99. |
| C-BUY-12 | Summary under the item | Bought at {store} |
| C-BUY-13 | Summary under the item | Order {order} |
| C-BUY-14 | Placeholder (example only, TPM comment P2) | e.g. https://www.store.com/item |
| C-BUY-15 | Placeholder | e.g. 112-4455667 |
| C-BUY-16 | Placeholder | e.g. 24.99 |

### MVP build: added for the real My list, Everyone and My claims (UI_INTERACTION_MAPS §3–§5)
| ID | Element | Text |
|---|---|---|
| C-ITEM-34 | Error: link isn't a web address | That link doesn't look right. Paste the full address, starting with https:// |
| C-ITEM-35 | Error: too many links (server check; the form stops at 5) | "Something like this" can have up to 5 links. |
| C-ITEM-36 | Error: someone chosen can't be chosen any more | {name} can't be chosen any more. Pick someone else. |
| C-ITEM-37 | Item changed elsewhere (409) | This item was changed somewhere else. Here's the latest version. |
| C-ITEM-38 | Save button while saving | Saving… |
| C-LIST-25 | List didn't load | Couldn't load your list. Check your connection and try again. |
| C-LIST-26 | Button | Try again |
| C-LIST-27 | Item nobody else can see (G13) | No one else can see this. Edit it to choose who can. |
| C-GRP-08 | Everyone or My claims didn't load | Couldn't load the lists. Check your connection and try again. |
