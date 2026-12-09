# BeforeItMelts design system

All the CSS lives in `index.html`, inside `<style>`. Every colour, type size, corner radius, shadow and animation length is a CSS custom property (a token). A theme is just a set of token values.

- **Her theme** (pine, cream and patrol orange, the ◆ mark and the ridge line) is `:root`. It is the default.
- **Frost** is `:root[data-theme="frost"]`. It is optional, switched with the ❄ button next to EN, and remembered in `localStorage` (`bim_theme`).

The approach follows the Elsewhere design system (`docs/DESIGN-SYSTEM.md`, `public/tokens.css` there) and the CodeSlack board's tokens.

## Rules for agents

1. **Use tokens only.** In CSS and in `style="…"` attributes, write `var(--…)` for colours, font sizes, radii, shadows and durations. Do not write a raw hex colour, an `rgba()`, a pixel font size or a one-off radius. If nothing fits, add a token to `:root` (and to Frost if it must differ there), and say why in the commit.
2. **Text colours meet WCAG AA (at least 4.5:1) in both themes.** Check any new pair, and add it to the tables below.
3. **Put new CSS in its own marked block** near the section it belongs to: `/* ===== §name (puppy) ===== */` … `/* ===== end §name ===== */`. Delete an older rule instead of stacking an override on top of it.
4. **Motion:** take every duration from a `--dur-*` token. Under `prefers-reduced-motion: reduce` they are all `0s`, so animations show their end state and the Frost snow stands still.
5. **Copy voice:** see "Copy voice" below. No AI-sounding lines.
6. **Don't change her default look** without her OK. Her original values stay in the first `:root` block. Refinements go in `§her theme refined`, which can be deleted as one block.

## Colour tokens

| Token | Use | Her theme | Frost |
|---|---|---|---|
| `--bg` | page background | `#F6EBD3` | `#EAF3FA` |
| `--card` | cards, inputs | `#FFF9EA` | `#FBFDFF` |
| `--soft` | quiet fills | `#EFE2C8` | `#DDEAF5` |
| `--line` | borders | `#E5D9BE` | `#CFDFEC` |
| `--ink` | text | `#0F2A20` | `#0B2340` |
| `--muted` | secondary text | `#5C6055` (was `#666A5E`) | `#46596F` |
| `--faint` | hints, switch track, radio rings | `#6E6A5E` (was `#A39F92`) | `#5D7085` |
| `--band`, `--band-ink`, `--band-muted`, `--band-tile` | the dark top band and sign-in page | `#0F2A20`, `#FAF0DA`, `#A9B3A2`, 8% cream | `#0B2340`, `#F1F7FC`, `#AFC4D8`, 8% frost |
| `--band-line…` (`-xs`, `-sm`, plain, `-md`, `-lg`) | hairlines on the band | white at 14/16/18/22/30% | same |
| `--orange` | accent fill: main buttons, ＋, selected date | `#FF5A1F` | `#1D5FA6` (glacier blue) |
| `--orange-ink` | text on the accent fill | `#0F2A20` (was `#FFF8EC`) | `#FFFFFF` |
| `--orange-soft` | soft accent fill (badges) | `#FFE6D6` | `#D6E7F7` |
| `--accent-text` | accent-coloured text (demo note, badges, tags) | `#B23A08` (was `--orange`) | `#1D5FA6` |
| `--accent-on-band` | accent on the dark band (focus, sign-in demo note) | `--orange` | `#8FD0F5` |
| `--mark` | the ◆ before the wordmark | `#FF5A1F` | `#FF5A1F` (kept) |
| `--ridge` | the ridge line on the sign-in page | `--band-muted` | `#8FD0F5` |
| `--flake` | Frost snow on the sign-in page | transparent (no snow) | white at 80% |
| `--ok`, `--ok-soft` | confirmed / approved | `#18703F` (was `#1E8A4B`), `#DEF1E4` | `#18703F`, `#DCF0E4` |
| `--danger` | errors, delete | `#C2261B` | `#B0231A` |
| `--band-err` | error text on the band | `#FFB199` | same |
| `--vibe`, `--vibe-soft` | i/e personality badge | `#9E4510` (was `#c2571a`), `#fdebd9` | `#1D5FA6`, `#D6E7F7` |
| `--dot` | red "new" dot on the avatar | `#E5322D` | same |
| `--google-ink` | text on the Google button | `#1F1F1F` | same |
| `--knob` | switch knob | `#FFFCF5` | same |
| `--backdrop` | behind bottom sheets | pine at 45% | navy at 45% |

### Contrast (WCAG AA needs 4.5:1)

| Pair | Her original | Her theme now | Frost |
|---|---|---|---|
| `--ink` on `--bg` | 12.93 | 12.93 | 14.07 |
| `--muted` on `--bg` / `--card` / `--soft` | 4.68 / 5.28 / 4.32 ✗ | 5.44 / 6.13 / 5.03 | 6.41 / 7.06 / 5.88 |
| `--faint` on `--bg` / `--card` | 2.24 ✗ / 2.52 ✗ | 4.57 / 5.14 | 4.54 / 5.00 |
| `--orange-ink` on `--orange` (main buttons) | 2.95 ✗ | 4.91 | 6.48 |
| `--accent-text` on `--bg` / `--card` / `--orange-soft` | 2.63 ✗ / 2.97 ✗ / 2.60 ✗ | 5.07 / 5.71 / 5.01 | 5.77 / 6.36 / 5.13 |
| `--band-ink` / `--band-muted` on `--band` | 13.51 / 7.04 | same | 14.64 / 8.81 |
| `--accent-on-band` on `--band` | 4.91 | 4.91 | 9.41 |
| `--band-err` on `--band` | 8.74 | same | 9.29 |
| `--ok` on `--ok-soft` | 3.72 ✗ | 5.19 | 5.14 |
| `--danger` on `--bg` / `--card` | 4.95 / 5.57 | same | 6.03 / 6.64 |
| `--vibe` on `--vibe-soft` | 3.87 ✗ | 5.45 | 5.13 |

## Type

Fonts: `--display` (Archivo, then the system Chinese fonts) for everything, and `--mono` (DM Mono) for eyebrows and numbers.

Sizes run from `--fs-1` (smallest) to `--fs-25` (largest), plus `--fs-signin-word` and `--fs-signin-tag` (fluid `clamp()` on the sign-in page). Each step started as one size she used. The refinement raised the smallest steps to 12px (11px for the calendar counts) and removed the half-pixel sizes.

| Token | Her original | Now | Used for |
|---|---|---|---|
| `--fs-1` | 9.5px | 11px | calendar day counts |
| `--fs-2` | 10px | 11px | small label under ＋ |
| `--fs-3` | 10.5px | 12px | per-day price unit, brand, date-stub count |
| `--fs-4` | 11px | 12px | badges, weekday letters |
| `--fs-5` | 11.5px | 12px | eyebrows |
| `--fs-6` | 12px | 12px | footnotes, links |
| `--fs-7` | 12.5px | 13px | demo note |
| `--fs-8` | 13px | 13px | hints |
| `--fs-9` | 13.5px | 14px | small buttons |
| `--fs-10` | 14px | 14px | tabs, buttons |
| `--fs-11` | 14.5px | 15px | |
| `--fs-12` | 15px | 15px | body |
| `--fs-13` … `--fs-25` | 16, 17, 18, 19, 20, 22, 23, 24, 28, 30, 34, 36, 38px | unchanged | titles, prices, avatar initials |

For new CSS, prefer `--fs-6` (12), `--fs-8` (13), `--fs-10` (14), `--fs-12` (15, body), `--fs-14` (17), `--fs-17` (20), `--fs-21` (28, page titles).

## Shape, shadow and motion

- **Radii:** `--r-1` … `--r-11` = 2, 4, 6, 8, 10, 12, 14, 16, 18, 20 and 24px, plus `--r-round` (50%, avatars and dots) and `--r-pill` (999px, chips).
- **Shadows:** `--shadow-accent` (glow under ＋ and the floating button), `--shadow-hairline`, `--shadow-knob`, `--shadow-sheet`.
- **Durations:** `--dur-fast` .15s (switches, hovers), `--dur-quick` .2s (fades), `--dur-sheet` .22s (bottom sheet slides up) and `--dur-snow` 28s (one Frost snow loop). All are `0s` under reduced motion.

## Components

| Class | What |
|---|---|
| `.band` | the dark top band with the wordmark, EN, ❄ and the avatar |
| `.si` | the full-page sign-in (on `body.signin`) |
| `.btn` + `.or` / `.dark` / `.ghost` / `.block` | buttons: accent fill, pine fill, outline, full width |
| `.go` | the button in a card's stub |
| `.tk`, `.tk-main`, `.tk-stub` | the gear card with the torn ticket stub on the right |
| `.badge` (+ `.gd`, `.sz`, `.vb`, `.p`, `.w`) | small labels: gender, size, personality, status |
| `.tabs`, `.gtabs`, `.stabs` | gear-type tabs, gender chips, size chips (they get `aria-pressed`) |
| `.pill`, `.opt` | choice chips and options in forms |
| `.field` | label + input |
| `.sheet`, `.sheet-bg` | bottom sheet and its backdrop |
| `.demo` | the dashed preview-mode note |
| `.fab` | the round ＋ button |
| `.me` (+ `.lg`, `.th`, `.av`) | round buttons in the band: language, theme, avatar |

## Copy voice

The site is for riders lending gear to riders nearby. Write like a friend who rides sending a text. Her line "嘘，山上下雪了" is the model.

- No slogan pairs ("A，B" taglines), no feature lists joined with "·", and no marketing words or cheerful filler.
- Avoid stock patterns like "不登录，先 X" or "先 X 再 Y".
- Chinese first, with an English version in `L('中文', 'English')`.
- When unsure, cut the line rather than add one.
- The headline and the guest button live in `SITE_COPY` (search for "§site copy"). Change them there. The `<title>`, `description` and `og:*` tags in `<head>` must be changed by hand to match.

## Undo

- **Frost:** delete `§frost theme`, `§frost theme toggle`, the two `${themeBtn()}`, the `data-theme-btn` line in `bindTop`, and the `bim_theme` one-liner in `<head>`.
- **The refinement of her theme:** delete the `§her theme refined` block.
- **The tokens:** reverting them is not needed. With both blocks above deleted, the page renders exactly as before (checked pixel by pixel).

## Redesign tokens (v2, added in M0)

These are defined but mostly not used yet; the redesign screens (dock, dialogs, cards, rentals) start using them step by step. Each has a value in her theme, in the refinement and in Frost.

| Token | Use | Her original (`:root`) | `§her theme refined` | Frost |
|---|---|---|---|---|
| `--sp-1` … `--sp-6` | spacing | 4, 8, 12, 16, 24, 32px | — | — |
| `--r-ctl` | buttons, inputs, segmented track | `--r-4` 8px | `--r-5` 10px | — |
| `--r-card` | cards, dropdowns | `--r-6` 12px | `--r-8` 16px | — |
| `--r-sheet` | dialogs | `--r-11` 24px | `--r-8` 16px | — |
| `--r-row` | list rows, calendar days | `--r-3` 6px | — | — |
| `--fw-title` / `--fw-ui` | titles / buttons, tabs, chips | 900 / 800 | 700 / 600 | — |
| `--fs-hero` | landing title | `clamp(32px,9vw,44px)` | — | — |
| `--line-strong` | input borders, secondary buttons | `#8A7F64` | — | `#6F88A0` |
| `--orange-strong` | primary hover | `#FF7440` | — | `#174E8A` |
| `--orange-tint` | selected chip border, dock indicator ring | `#FFC9AD` | — | `#A9C6E2` |
| `--focus` / `--focus-on-band` | focus ring on light / on the band | `--accent-text` / `--accent-on-band` | (resolves to `#B23A08`) | `#1D5FA6` / `#8FD0F5` |
| `--focus-halo` | 3px input halo | `rgba(255,90,31,.08)` | `rgba(178,58,8,.08)` | `rgba(29,95,166,.08)` |
| `--shadow-1` / `-2` / `-3` | chips / raised cards / floating (dock, toast) | pine at 6% / 6%+6% / 18% | — | navy, same alphas |
| `--shadow-sheet` | dialogs | `0 18px 50px rgba(10,20,16,.35)` | `0 24px 80px …15%, 0 4px 16px …8%` | navy, same |
| `--snow` | landing snow | cream at 85% | — | `--flake` |
| `--map-sea` / `--map-land` / `--map-line` | trip map | `--band` / `#EDE6D6` / `#CDBF9F` | — | `--band` / `#E6F0F8` / `#B5CADC` |
| `--map-ring` | range ring | `--accent-text` | (`#B23A08`) | `#1D5FA6` |
| `--radar` | radar wedge (decorative) | `rgba(255,90,31,.30)` | `rgba(178,58,8,.30)` | `rgba(29,95,166,.30)` |
| `--dur-brisk` / `-mid` / `-calm` / `-slow` / `-spin` / `-breathe` | motion | .25 / .3 / .4 / .6 / .8 / 1.6s | — | — |
| `--ease` / `--ease-back` / `--ease-io` | standard / pop / camera | `cubic-bezier(.2,.8,.2,1)` / `(.2,1.4,.4,1)` / `(.65,0,.35,1)` | — | — |

Under `prefers-reduced-motion: reduce` every `--dur-*` is `0s` and every animation and transition delay is removed. JS reads durations with `durMs('--dur-mid')` and treats 0 as "jump to the end".
