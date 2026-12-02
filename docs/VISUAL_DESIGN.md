# Visual Design: the brand refresh (proposal)

| | |
|---|---|
| **Status** | **PROPOSAL for TPM approval (G57).** No code changed yet. |
| **Date** | 2026-12-02 |
| **Review page** | Private artifact with before/after screenshots in light and dark mode: https://claude.ai/artifact/JBCmpvp1wRaKVobBnpoiiE |
| **Scope** | Colour, font, corner rounding and spacing only. **No change to workflow, features, wording (C- IDs), order of things or steps.** Same shadcn/ui components (ADR-15). |
| **Reference** | Screenshots of the Beli app supplied by the TPM (r/beliapp could not be reached from the cloud session). We borrow the *feel* only: no logo, name, artwork or icons are copied. |

## 1. What we took from the reference
- One deep teal does the work (main buttons, headings to notice, links); the rest is black, grey and white.
- Pill-shaped buttons: filled teal for the main action, outlined for the rest; full-width pills for big calls to action.
- Flat cards: thin light border or soft grey fill, rounder corners, no shadows.
- Soft grey filled text fields.
- A bold serif wordmark; the phone's own sans-serif font for everything else.
- Generous padding, bold row titles with grey details, thin dividers.

## 2. Colour tokens (`src/web/index.css`)
| Token | Light | Dark | Used for |
|---|---|---|---|
| `--primary` | `#1F4E5B` | `#86C1CC` | Buttons, page titles, links, active tab |
| `--primary-foreground` | `#FFFFFF` | `#0B1A1E` | Text on buttons |
| `--background` | `#FFFFFF` | `#0E1719` | Page |
| `--card` / `--popover` | `#FFFFFF` | `#152226` / `#182729` | Item blocks, sections, pop-ups |
| `--surface` *(new)* | `#F4F6F8` | `#132024` | Picture spots, Removed panel, banners |
| `--secondary` / `--accent` | `#E8F0F2` | `#1E3338` | Secondary buttons, badges, hover |
| `--foreground` | `#1A2124` | `#E8EFF0` | Body text |
| `--muted` | `#F2F4F5` | `#1B2B2F` | Field fill |
| `--muted-foreground` | `#5E6A6F` | `#9DAEB2` | Grey details |
| `--border` | `#E1E6E8` | white 10% | Card borders, dividers |
| `--input` | `#848F95` | `#647479` | Field borders (3 : 1, WCAG 1.4.11) |
| `--brand` (stars only) | `#B7791F` | `#E6B656` | Really want ★ |
| `--success` *(new)* | `#2F7D57` | `#6CC497` | Bought, confirmations |
| `--destructive` | `#B4382B` | `#F0806F` | Errors, Delete forever |

Contrast checked: button text 9.1 / 8.9 : 1; teal headings 9.1 : 1; grey details 5.6 / 7.1 : 1; star 3.6 / 8.7 : 1 (icon); bought 5.0 / 7.7 : 1; field borders 3.3 / 3.4 : 1.

## 3. Fonts
- **Display:** Fraunces (bold, variable) for page titles, sheet titles and the wordmark. Self-hosted from the npm package `@fontsource-variable/fraunces` (pinned, at least 14 days old, ADR-13). New package → **access request AR-11**.
- **Body:** the device's own font stack (`-apple-system, "SF Pro Text", "Segoe UI", Roboto, system-ui, sans-serif`). No download.

## 4. Layout adjustments
| Part | Today | Proposed |
|---|---|---|
| Buttons | Rounded rectangles; black / white | Pills, teal, semibold; full-width buttons 48 px |
| Corners | 10 px | Item blocks 14 px, cards 16 px, pop-ups 20 px, fields 12 px |
| Cards and item blocks | Light shadow | Flat, thin border, inner padding 14–16 px |
| Fields and dropdowns | White, thin border | Soft grey fill with a 3 : 1 border |
| Page titles | 20 px bold sans | 28 px Fraunces, teal |
| Person names (Everyone, My claims) | Bold black | Bold teal, 20 px |
| Picture spot | 56 px, bordered | 64 px, soft surface, no border |
| Section labels (Removed, Bought, Last season) | Bold sentence case | Small bold capitals, letter-spaced; Removed on a soft panel |
| Bottom tabs | Orange line on active tab | Bold teal label with a short teal bar; translucent bar |
| Badges, tick-boxes | Grey; orange tick-boxes | Teal-tint pills; teal tick-boxes |
| Page side margins | 16 px | 20 px |
| Home header line | Empty | "Gift Lists" wordmark (TPM choice) |

Unchanged: 44 px tap targets, no sideways scroll at 360 px (NFR-1), dark mode following the device (G23), all wording and flows.

## 5. How it would be built (after approval)
Change the tokens in `src/web/index.css` and the shared parts (`button`, `card`, `input`, `native-select`, `badge`, item block, tab bar, sheet, confirm) — not screen by screen. Re-run `npm run screens` and `npm run verify`, add a browser test that the theme tokens are applied, then the usual loop: prototype → dev with the Comment button. Nothing to prod.

## 6. Decisions needed
| # | Question | Recommendation |
|---|---|---|
| G57 | Approve the palette, fonts and layout changes above | Approve |
| AR-11 | Add `@fontsource-variable/fraunces` (self-hosted heading font) | Approve; the alternative is a system serif, which looks different on every phone |
| G57a | Show the "Gift Lists" wordmark in Home's empty header line | Yes: it gives the app a recognisable face without adding words to read |
