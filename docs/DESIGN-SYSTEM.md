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

## Components (v2, redesign)

One family, copied from Elsewhere v2 and the CodeSlack board. Each restyle sits in its own `§v2 … (puppy)` block next to the section it replaced, and the old rule was deleted.

| Class | What | Notes |
|---|---|---|
| `.btn.or` (+ `.block`) | **the** primary button | `--orange` fill, `--orange-ink` text, `--r-ctl`, 44px (50px block with a trailing arrow); hover `--orange-strong`; press moves 1px |
| `.btn` | secondary | `--card`, 1px `--line-strong`; hover border `--focus` |
| `.btn.danger`, `.btn.sm`, `.btn.ghost` | danger / small (36px, 44px on touch) / transparent on the band | `.btn.dark` is retired |
| `.linkbtn` (+ `.mute`) | text link button | `--accent-text`, soft underline |
| `.card`, `.sec`, `.wcard` | plain card | `--card`, 1px `--line`, `--r-card`, no shadow |
| `.gc` | gear card on 找雪具 | `--shadow-2`, hover `--shadow-3`; name and price, weekend price, her description, owner/city/distance, next 5 open days, full-width 预约; guest version hides price, dates and owner |
| `.grp-h` | group header (就在附近, 等对方回复, …) | `--fs-14` title + `--muted` count |
| `.pill`, `.gtabs button` | chips | `--r-pill`, `--bw-key` `--ink` border; selected = `--ink` fill with `--bg` text (declutter G3) |
| `.tabs` | gear-type tabs | 2px `--orange` underline on the current one |
| `.seg` + `.seg-ind` | segmented switch (我租的 / 我借出的) | the indicator slides with `--i` |
| `.badge`, `.st` | small labels / request status | `.st.pending` (breathing dot), `.booked`, `.gone`, `.past` |
| `.field` + inputs | form field | 48px inputs, `--line-strong`; focus = `--focus` border + 3px `--focus-halo` |
| `.opt` | choice card | selected = `--orange-soft` + check mark |
| `.demo`, `.tip`, `.fun` | callout | `--orange-soft` block, no edge; the demo note is a small 「预览」 tag after the wordmark (declutter P1-5) |
| `.empty` | empty state | the only dashed line left |
| `dialog.dlg` (`openDialog`) | every pop-up | native `<dialog>`, blocks the page; centred ≥600px, bottom sheet below; `blocking:true` ignores backdrop clicks (booking, edit gear) |
| `.dock` (`setDock`) | floating 3-tab bar + ＋ | drawn once; only `--i` and `aria-current` change |
| `.rq` (+ `.rq-wrap`) | rental card in 我的租赁 | 4px status edge, date block; leaves its group by collapsing |
| `.toast` | short note | above the dock; shown after a dialog closes |
| utilities | `.mt-*`, `.mb-*`, `.ta-c`, `.row`, `.grow`, `.sr-only`, `.cp`, `.c-ok`, `.c-acc`, `.bg-or`, … | instead of `style=""` (`check-syntax` allows only a few dynamic ones) |

## Motion (every action)

All durations are tokens, so `prefers-reduced-motion: reduce` turns every one to 0 and removes delays. JS uses `durMs()` and jumps to the end when it is 0.

| Action | Animation | Token |
|---|---|---|
| Switch tabs (找雪具 ↔ 我的租赁 ↔ 我的) | page slides in from the right or left; dock indicator slides; icon settles | `--dur-calm`, `--dur-mid` |
| Other page changes | content rises in | `--dur-brisk` |
| Open the post form from ＋ | form rises up | `--dur-calm` |
| Buttons, chips, options | colour and border fade; press moves 1px | `--dur-fast` |
| Gear cards, groups | rise in, first four staggered 40/80/120ms | `--dur-brisk` |
| Dialog open / close | ≥600px: fade + lift; phone: slides up / down; backdrop fades | `--dur-mid` / `--dur-calm` |
| Booking calendar | month slides; picked day fills orange and settles; day pills rise | `--dur-calm`, `--dur-brisk` |
| Booking sent | dialog closes, toast rises, 我的租赁 icon settles | — |
| 我租的 ↔ 我借出的 | indicator slides; panel slides | `--dur-mid`, `--dur-calm` |
| 同意 / 拒绝 / 撤回 / 取消 / 知道了 | card collapses (height → 0, fade), then the moved card settles in its new group | `--dur-mid`, `--dur-calm` |
| Two-tap confirm | label turns 「再点一次确认」 in danger colours; reverts after 3 s | `--dur-fast` |
| Pending badge | dot breathes | `--dur-breathe` |
| Copy a contact | row flashes `--ok-soft`, toast | `--dur-brisk` |
| Inputs | border + halo fade; errors rise in | `--dur-fast`, `--dur-quick` |
| Post form calendar | tapped day settles | `--dur-brisk` |
| After posting | lands on 我借出的, the new card settles | `--dur-calm` |
| ❄ theme switch | page colours fade | `--dur-mid` |

## Copy voice

The site is for riders lending gear to riders nearby. Write like a friend who rides sending a text. Her line "嘘，山上下雪了" is the model.

- No slogan pairs ("A，B" taglines), no feature lists joined with "·", and no marketing words or cheerful filler.
- Avoid stock patterns like "不登录，先 X" or "先 X 再 Y".
- Chinese first, with an English version in `L('中文', 'English')`.
- When unsure, cut the line rather than add one.
- The headline and the guest button live in `SITE_COPY` (search for "§site copy"). Change them there. The `<title>`, `description` and `og:*` tags in `<head>` must be changed by hand to match.

## Undo

- **The redesign screens** (dock, dialogs, `.gc`, 我的租赁, 我的, post form): revert their merge commits on `puppy/dev`. Deleting `§her theme refined` only reverts colours, radii, weights and shadows, not the new markup.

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
| `--fw-title` / `--fw-ui` | titles, names, prices / buttons, tabs, chips | 900 / 800 | 900 / 800 | 900 / 800 |
| `--fs-hero` | landing title | `clamp(36px,10.5vw,44px)` | — | — |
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

## Declutter rules (2026-12-12, `styles/declutter.css`)

Ian: 「手机上仍然太臃肿……加粗、加粗边框」 (reference: Trail Crew). Full spec: `redesign/DECLUTTER-SPEC.md`.

| Rule | What |
|---|---|
| G1 one border weight | everything with a border uses `--bw-key` (2px): controls (inputs, 改, secondary `.btn`, chips, segmented tracks, icon buttons, the dock bar) in `--ink`; cards (`.gc`, `.fsum`, `.rq`, `.cp`) in `--line-strong`, no shadow; dialogs keep `--shadow-sheet` |
| G2 weights and sizes | 400 body, `--fw-ui` 800 controls, `--fw-title` 900 headings / names / prices; sizes `--fs-6`, `--fs-10`, `--fs-12`, `--fs-14`, `--fs-21`, `--fs-hero` |
| G3 one accent fill | `--orange` only on the page's main action and the dock ＋; selected chips, segments, radius and the dock tab are `--ink` with `--bg` text; selected dates keep the theme colour; a card's 预约 is an `--ink` outline (filled in the sheet and the booking dialog) |
| G5 never above the fold | demo callouts, long hints, duplicate counts, repeated info, decorative icon tiles |
| Icon buttons | `.ic-btn`: a 44px square with a `--bw-key` `--ink` border (分享, 分享清单) |
| Radius chip | `.rad-chip` 「25 英里」 unfolds the segmented track with the `0fr → 1fr` fold |
