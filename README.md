# BeforeItMelts ❄️

[![Live Site](https://img.shields.io/badge/beforeitmelts.fyi-正式站-1e4d3b?style=flat-square)](https://beforeitmelts.fyi)
![Branch](https://img.shields.io/badge/puppy%2Fdev-副本-e86a2c?style=flat-square)
![Safe](https://img.shields.io/badge/正式站-未改动-2e8b57?style=flat-square)
![Theme](https://img.shields.io/badge/Frost-可选主题-4a90c2?style=flat-square)

**嘘，山上下雪了。❄️** BeforeItMelts（https://beforeitmelts.fyi）是附近雪友按天互租雪具的小站：单板 🏂、双板 ⛷️、雪裤、雪镜 🥽 和其他物品。物主挂出空闲日期，雪友申请后当面交接；租金和押金在线下付，网站不经手钱。

BeforeItMelts is a small Chinese-language site where nearby riders rent ski and snowboard gear to each other **by the day**. An owner lists an item and open days; a renter requests days; after approval they meet in person. Payment and deposit happen off-site; the site never handles money.

## 这个分支是什么 / What this branch is

> [!TIP]
> 🐶 我们在副本分支 `puppy/dev` 上试了些小改动 🎁，正式站一点没动。你可以随便看看，喜欢就拿走，不用也没关系。
>
> We tried a few ideas on this `puppy/dev` copy 🎁. The live site is untouched. Take what you like, skip the rest.

### 和 main 比，多了什么 / What's different from main

- 📝 **说明：** 这份 README，加上给你的 Claude 看的 `CLAUDE.md`。
  This README and a short `CLAUDE.md` for your Claude.
- 🗂️ **SQL 历史：** `supabase/migrations/` 把 `claude/schema-transfer` 里每版 SQL 按时间单独存档，方便回查。
  `supabase/migrations/`: every past SQL version from `claude/schema-transfer`, one file each in order.
- 🧪 **本地测 SQL：** 不用 Supabase 账号，在电脑上就能跑一遍这些 SQL。
  A small script to replay the SQL locally, no Supabase account needed.
- ✅ **自动检查：** 推送到 `puppy/*` 时自动检查脚本语法、数据库函数、手机与电脑端打开是否报错。
  Pushes to `puppy/*` auto-check script syntax, database functions, and phone/desktop page loads.
- 🔖 **代码目录：** `index.html` 加了目录和分节注释，代码本身没动。
  Table of contents and section comments in `index.html`; code unchanged.
- 🎿 **首页与入口：** 标题、分享预览和首页文案写明租雪具；Google 登录下多了「随便看看」按钮。
  Title, link preview and headline now say snow gear rental; added a 「随便看看」 button under Google sign-in.
- 🎨 **主题微调：** 颜色、字号、圆角改成 CSS 变量（见 `docs/DESIGN-SYSTEM.md`）。仍保留你的墨绿、米白和橙色，只把橙色按钮字改成深绿、调深橙/灰小字、最小字号 12px。删掉 `index.html` 里的「§her theme refined」就能完全还原。
  Colours, sizes and corners use CSS variables (see `docs/DESIGN-SYSTEM.md`). Your pine, cream and orange stay; orange buttons use dark green text, orange/grey text is slightly darker, and 12px is the minimum size. Delete "§her theme refined" in `index.html` to undo.
- ❄️ **Frost 主题：** 可选的冰雪配色，点小雪花切换，默认还是你的主题。
  Optional icy theme via the snowflake toggle; yours stays default.
- 👂 **无障碍标签：** 补上读屏标签（邮箱、验证码、筛选按钮）。
  Screen-reader labels for email, code and filter buttons.
- 🧤 **雪具尺码：** 可选填的尺码栏。
  Optional size field on gear.
- 🚩 **举报入口：** 预约面板里加了「举报」链接，连到原有举报功能。
  Report link in the booking panel, using your existing report feature.
- 🌿 **其他分支：** `main` 和 `claude/schema-transfer` 只加了 README，其余未动。
  `main` and `claude/schema-transfer` only got a README.

### 先看一眼 / Take a look

```sh
node scripts/preview.mjs
```

👀 本地打开预览，只用示例数据，碰不到正式数据库。Mac 可双击 `preview.command`，Windows 双击 `preview.bat`。截图过几天补上 ✨

Opens locally with sample data, away from your database. Double-click `preview.command` (Mac) or `preview.bat` (Windows). Screenshots coming soon ✨

### 想用的话 / If you want to use it

如果你愿意用，挑顺手的方式就行（不用也没关系 🫶）：

Pick whichever works for you (skipping is fine too 🫶):

- 🎁 **全都要：** 把 `puppy/dev` 合进 `main`，Cloudflare 约一分钟上线。
  **All of it:** merge `puppy/dev` into `main`; Cloudflare deploys in ~1 minute.
- 🍒 **只要几样：** 告诉你的 Claude 要哪几个，用 `git cherry-pick` 挑过去。
  **Only some:** tell your Claude which ones to `git cherry-pick`.

大部分改动合过去就能用，只有两处需要后台点一下（都可选）：

Most changes work right after merging. Two optional dashboard steps:

- 🧤 **雪具尺码：** 在 Supabase SQL Editor 跑 S4。不跑也能用，只是没尺码。
  **Gear size:** run S4 in Supabase SQL Editor. Without it, the page works without sizes.
- 🔗 **在线预览：** 在 Cloudflare 开分支预览（S2）、Supabase 加回调（S3），仅在线看分支时用到。
  **Online preview:** Cloudflare branch preview (S2) and Supabase Google redirect (S3), only if you want a live preview URL.

> [!NOTE]
> 🐾 在线预览连的是正式数据库，随便看看没关系，发布和预约留给正式站。
>
> Online previews use the real database — browsing is fine; keep posting and booking on the live site.

<details>
<summary>给 Claude 的详细步骤 / Step-by-step for Claude</summary>

每一步写着谁来做、在哪里、做什么、怎么确认、不做会怎样、怎么撤回。`TA only` 是只有你能在后台点的；`Claude can prepare, TA runs` 是 Claude 准备好、你来运行；`Claude can do` 是 Claude 自己就能做。长的 SQL 在 `supabase/migrations/`，这里只写文件名。

Each step says who does it, where, what, how to check it, what happens without it, and how to undo it. `TA only` = only she can click it in a dashboard; `Claude can prepare, TA runs` = Claude prepares, she runs it; `Claude can do` = Claude can do it alone. Long SQL lives in `supabase/migrations/`; steps only name the files.

### S1 · 历史 SQL 不用再跑 / Reconstructed migrations: nothing to run
- **Who:** Claude can do（只需检查 / check only）
- **Depends on:** —
- **Where:** Supabase → SQL Editor
- **Do:** 不运行任何文件。`supabase/migrations/` 里开头写着 `reconstructed from claude/schema-transfer` 或 `NOT reconstructed … Known gap` 的文件，是数据库里早就有的东西，不用再跑。
  Run nothing. Files whose header says `reconstructed from claude/schema-transfer` or `NOT reconstructed … Known gap` describe what the live database already has, so there is no need to run them again.
- **Check:** `select count(*) from information_schema.columns where table_schema='public' and ((table_name='listings' and column_name in ('pinned','vibe')) or (table_name='alerts' and column_name='intro'));` → `3`
- **If skipped:** 没影响 / no effect（这一步只是确认 / it is only a check）。如果结果不是 3，说明线上数据库和历史文件不太一样，先问问 TA。/ If the result is not 3, the live database differs from the files; ask her before going on.
- **Undo:** —

### S2 · 给 `puppy/dev` 开预览（可选）/ Preview builds for `puppy/dev` (optional)
- **Who:** TA only
- **Depends on:** —
- **Where:** Cloudflare dashboard → Workers & Pages → 这个网站的项目 / this site's project → Settings → Builds → Branch control
- **Do:** 确认 “Preview branches” 包含 `puppy/dev`（或 All non-Production branches）。
  Make sure “Preview branches” includes `puppy/dev` (or All non-Production branches).
- **Check:** 推一次 `puppy/dev` 后，Deployments 里出现 `puppy/dev` 的部署，`https://puppy-dev.<项目名 / project>.pages.dev/version.txt` 能打开。/ After the next push to `puppy/dev`, a `puppy/dev` deployment shows under Deployments and `https://puppy-dev.<project>.pages.dev/version.txt` opens.
- **If skipped:** 没有预览网址；正式网站不受影响。/ No preview link; the live site is unaffected.
- **Undo:** 把 Branch control 改回原来的设置。/ Set Branch control back.
- 预览网址连的是正式数据库，看看没关系，发布、预约和删除留给正式网站。/ The preview uses the real database: looking around is fine; posting, booking and deleting are best left to the live site.

### S3 · 预览上也能 Google 登录（可选）/ Google sign-in on the preview (optional)
- **Who:** TA only
- **Depends on:** S2
- **Where:** Supabase dashboard → Authentication → URL Configuration → Redirect URLs
- **Do:** Add URL → `https://puppy-dev.<项目名 / project>.pages.dev/**`（和 S2 的预览网址同一个 / same host as S2）。
- **Check:** 在预览网址上用 Google 登录，登录完回到预览网址，而不是 beforeitmelts.fyi。/ Google sign-in on the preview lands back on the preview, not on beforeitmelts.fyi.
- **If skipped:** 预览上 Google 登录会跳回正式网站；邮箱验证码登录不受影响。/ Google sign-in on the preview lands on the live site; email-code sign-in is unaffected.
- **Undo:** 在 Redirect URLs 里删掉这一行。/ Delete that entry from Redirect URLs.

### S4 · 雪具尺码（选填）/ Optional size on gear
- **Who:** Claude can prepare, TA runs
- **Depends on:** S1
- **Where:** Supabase → SQL Editor
- **Do:** 打开 `supabase/migrations/202612090640_listing_size.sql`，整个文件复制进去，点 Run。只加一列 `listings.size`、给两个列表视图加上这一列、加一个函数 `set_listing_size`；不改已有的函数。
  Paste the whole of `supabase/migrations/202612090640_listing_size.sql` and click Run. It only adds the column `listings.size`, appends it to the two list views and adds the function `set_listing_size`; existing functions are not changed.
- **Check:** `select (select count(*) from information_schema.columns where table_schema='public' and column_name='size' and table_name in ('listings','public_listings','guest_listings')) as cols, (select count(*) from pg_proc where proname='set_listing_size') as fn;` → `cols = 3, fn = 1`。然后在网站上发布/编辑雪具，表单里出现「尺码（选填）」。/ Then the post/edit form shows "Size (optional)".
- **If skipped:** 网页和现在一样：表单里没有尺码，卡片上也没有尺码。/ The page stays as it is today: no size field, no size on cards.
- **Undo:** 用一个新的迁移往前修（删函数、把两个视图改回没有 `size` 的版本、删列）。/ Fix forward with a new migration (drop the function, recreate both views without `size`, drop the column).
- 如果 Run 报错 “cannot change name of view column” 之类：说明线上视图和历史文件不一样，什么都没改（整个文件是一个事务）。先问问 TA。/ If Run fails with something like "cannot change name of view column", the live views differ from the files and nothing was changed (the file is one transaction); ask her before going on.

**把下面这段贴给 Claude / Paste this to Claude:**

```text
Read the section "这个分支是什么 / What this branch is" (including "Step-by-step for Claude") and the section "Rules for agents" in README.md on the puppy/dev branch.
Do the steps in ID order (S1, S2, ...). For each step, do only what its "Do" line says, then run its "Check" and compare with the expected result.
Ask me before any step marked "TA only", and whenever a Check does not give the expected result.
Leave the files in supabase/migrations whose header says "reconstructed" or "Known gap" alone; the live database already has them.
Check with me before merging or pushing into main.
When you finish, tell me which steps are done, which are waiting for me, and each Check result.
```

</details>

## How it works

- **One file is the whole app.** `index.html` holds the HTML, CSS and one inline `<script>`. There is no build step and no framework.
- **The database is Supabase.** The page talks straight to Supabase: sign-in (email 6-digit code, or Google) through `/auth/v1/*`, a guest view `guest_listings`, and about 29 database functions (RPCs, e.g. `create_listing`, `book_days`, `approve_booking`). Row-level security and the RPCs decide who may see or change what. The URL and the public (publishable) key are at the top of the script in `index.html`.
- **Hosting is Cloudflare Pages.** Cloudflare deploys `main` to https://beforeitmelts.fyi about a minute after each push. Every push to `main` is a release.
- **Auto-refresh.** `version.txt` holds the build number; `const BUILD` in `index.html` holds the same number. When an open page sees a newer `version.txt`, it reloads once. Both are bumped by hand together.
- **Gear in old columns.** The site used to rent ski passes. Some database names still say `pass_*`: `pass_brand` now stores the gear type (snowboard, ski, pants, goggles, other) and `pass_product` stores the name typed for “other”.
- **Languages.** Chinese first, with an English switch (`L('中文', 'English')` in the code; the choice is kept in `localStorage`).

## Files

| Path | What it is |
|---|---|
| `index.html` | The whole site: markup, styles, script, Supabase calls, DEMO backend |
| `version.txt` | Build number checked by open pages for auto-refresh |
| `og.png` | Link-preview image (1200×630) |
| `next/index.html` | Redirects old `/next` links to `/` |
| `supabase/migrations/` | Database SQL in run order, history rebuilt from `claude/schema-transfer`; see its README for known gaps |
| `supabase/tests/` | SQL tests run by `scripts/test-migrations.mjs` |
| `CLAUDE.md` | Points agents to "Step-by-step for Claude" and the rules below |
| `scripts/`, `package.json` | Local checks (also run by CI); not needed to run the site |

## Branches

| Branch | Role |
|---|---|
| `main` | **Live.** Cloudflare Pages deploys it to beforeitmelts.fyi. |
| `puppy/dev` | Working branch for helper changes. Nothing here is live until it is merged into `main` by the owner. |
| `puppy/*` | Short feature branches, merged into `puppy/dev`. |
| `claude/schema-transfer` | Database SQL: `schema.sql` (first schema) and `mig.sql` (overwritten with each migration; older versions are in its git history). |

## Database changes

Database changes are run **by hand in the Supabase SQL editor** (Supabase dashboard → SQL Editor). There is no automatic migration step.

On `puppy/dev`, each change is a new file in `supabase/migrations/<YYYYMMDDHHMM>_<name>.sql` (additive and safe to re-run, ending with explicit `grant`/`revoke` lines and `notify pgrst, 'reload schema';`). A file that needs running also gets a step (S1, S2, …) in "Step-by-step for Claude" above, in the same fields. Run the SQL **before** the page that needs it goes live. Any page code that calls a new function keeps working if the SQL has not been run yet.

## Run it locally

```sh
python3 -m http.server 8000      # then open http://localhost:8000
```

This uses the **real** database. Only look around; don't book, list or sign up.

**DEMO mode** (no database, data kept in your browser): when `SUPABASE_URL` is empty the page runs on a built-in demo backend with sample listings. The admin password in DEMO mode is `demo1234`.

```sh
mkdir -p /tmp/bim-demo && cp -r og.png version.txt next /tmp/bim-demo/
sed "s|^const SUPABASE_URL = '.*';|const SUPABASE_URL = '';|" index.html > /tmp/bim-demo/index.html
cd /tmp/bim-demo && python3 -m http.server 8001   # http://localhost:8001
```

## Test the database SQL locally

```sh
npm install
node scripts/test-migrations.mjs   # replays supabase/migrations on in-memory Postgres, then runs supabase/tests
```

No Docker or Supabase account needed. It uses stand-ins for Supabase's roles and `auth` schema, so a pass means "tested on local Postgres with Supabase stubs", not on her database.

## Checks (CI)

`.github/workflows/check.yml` runs on every push to a `puppy/*` branch and on pull requests (it never deploys). Run the same checks locally:

```sh
npm install && npx playwright install chromium
npm run check
```

| Check | Script | Catches |
|---|---|---|
| Inline script syntax | `scripts/check-syntax.mjs` | a typo that would leave the site blank |
| RPC names | `scripts/check-rpcs.mjs` | `rpc('name')` in the page with no `create function name` in `supabase/migrations` (known gaps are allow-listed in the script) |
| Migrations | `scripts/test-migrations.mjs` | SQL that does not run, or a failing `supabase/tests/*.sql` |
| Page load | `scripts/check-page.mjs` | page or console errors in DEMO mode at 390×844 and 1440×900 (home, guest view, privacy); all outside requests blocked; screenshots in `test-results/page/` |

## Rules for agents

- Work on a `puppy/*` branch and merge into `puppy/dev`. `main` changes only when she says so. Keep history as it is (no rebase of pushed branches, no force-push).
- Keep her style, theme, naming and voice. User text is Chinese first, with the English line next to it.
- Styling follows `docs/DESIGN-SYSTEM.md`: tokens only (colours, type sizes, radii, shadows, durations), AA contrast in both themes (hers and Frost), new CSS in its own `§name (puppy)` block, and no AI-sounding copy.
- Keep tests away from live data and the live admin: no `admin_*` calls, bookings, listings, alerts, sign-ups or code requests on beforeitmelts.fyi or a preview. Previews use the production database.
- SQL is delivered as an unapplied migration file plus a line in "What's different from main" and a step in "Step-by-step for Claude" (fields: ID · Who · Depends on · Where · Do · Check · If skipped · Undo). Say “migration written, not applied”, never “fixed”.
- Page code that needs new SQL must fall back to today's behaviour when the function is missing (PostgREST `PGRST202`).
- Run `npm run check` before merging; look at the screenshots in `test-results/page/`.
- Commit messages: short, in the existing style.
