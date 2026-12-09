# BeforeItMelts

**嘘，山上下雪了。** BeforeItMelts（https://beforeitmelts.fyi）是附近雪友之间按天出租滑雪 / 单板装备的小网站：单板、双板、雪裤、雪镜和其他物品。物主挂出可租的日子，租的人选日子申请，物主同意后两人在线下当面交接；租金和押金在网站外面付，网站不经手钱。

BeforeItMelts is a small Chinese-language site where nearby riders rent ski and snowboard gear to each other **by the day**. An owner lists an item and the days it is free; a renter picks days and sends a request; once the owner approves, they meet in person to hand it over. Payment and deposit happen off-site; the site never handles money.

> [!IMPORTANT]
> ## ⚠️ TA / Claude 需要做的事 — What she or her Claude needs to do (Supabase & Cloudflare)
>
> `puppy/dev` 上的改动需要在 Supabase 或 Cloudflare 里做的事，**按 ID 顺序做**。每一步都用同样的格式。`TA only` = 只能你本人在后台点；`Claude can prepare, TA runs` = Claude 准备好，你来运行；`Claude can do` = Claude 自己能做。长的 SQL 在 `supabase/migrations/`，这里只写文件名。
> Steps that changes on `puppy/dev` need in Supabase or Cloudflare, **in ID order**, all in the same format. `TA only` = only she can click it in a dashboard; `Claude can prepare, TA runs` = Claude prepares, she runs it; `Claude can do` = Claude can do it alone. Long SQL lives in `supabase/migrations/`; steps only name the files.
>
> ### S1 · 已有的历史 SQL 不要再跑 / Reconstructed migrations: nothing to run
> - **Who:** Claude can do（只需检查 / check only）
> - **Depends on:** —
> - **Where:** Supabase → SQL Editor
> - **Do:** 不运行任何文件。`supabase/migrations/` 里开头写着 `reconstructed from claude/schema-transfer` 或 `NOT reconstructed … Known gap` 的文件，是数据库里早就有的东西，**不要再跑**。
>   Run nothing. Files whose header says `reconstructed from claude/schema-transfer` or `NOT reconstructed … Known gap` describe what the live database already has. **Never run them again.**
> - **Check:** `select count(*) from information_schema.columns where table_schema='public' and ((table_name='listings' and column_name in ('pinned','vibe')) or (table_name='alerts' and column_name='intro'));` → `3`
> - **If skipped:** 没影响 / no effect（这一步只是确认 / it is only a check）。如果结果不是 3，说明线上数据库和历史文件不一致：停下来告诉 TA。/ If the result is not 3, the live database differs from the files: stop and tell her.
> - **Undo:** —
>
> ### S2 · 给 `puppy/dev` 开预览（可选）/ Preview builds for `puppy/dev` (optional)
> - **Who:** TA only
> - **Depends on:** —
> - **Where:** Cloudflare dashboard → Workers & Pages → 这个网站的项目 / this site's project → Settings → Builds → Branch control
> - **Do:** 确认 “Preview branches” 包含 `puppy/dev`（或 All non-Production branches）。
>   Make sure “Preview branches” includes `puppy/dev` (or All non-Production branches).
> - **Check:** 推一次 `puppy/dev` 后，Deployments 里出现 `puppy/dev` 的部署，`https://puppy-dev.<项目名 / project>.pages.dev/version.txt` 能打开。/ After the next push to `puppy/dev`, a `puppy/dev` deployment shows under Deployments and `https://puppy-dev.<project>.pages.dev/version.txt` opens.
> - **If skipped:** 没有预览网址；正式网站不受影响。/ No preview link; the live site is unaffected.
> - **Undo:** 把 Branch control 改回原来的设置。/ Set Branch control back.
> - ⚠️ 预览网页连的是正式数据库：只点点看，不要在预览上下单、发布或删除。/ The preview uses the production database: look around, but don't book, list or delete there.
>
> ### S3 · 预览上也能 Google 登录（可选）/ Google sign-in on the preview (optional)
> - **Who:** TA only
> - **Depends on:** S2
> - **Where:** Supabase dashboard → Authentication → URL Configuration → Redirect URLs
> - **Do:** Add URL → `https://puppy-dev.<项目名 / project>.pages.dev/**`（和 S2 的预览网址同一个 / same host as S2）。
> - **Check:** 在预览网址上用 Google 登录，登录完回到预览网址，而不是 beforeitmelts.fyi。/ Google sign-in on the preview lands back on the preview, not on beforeitmelts.fyi.
> - **If skipped:** 预览上 Google 登录会跳回正式网站；邮箱验证码登录不受影响。/ Google sign-in on the preview lands on the live site; email-code sign-in is unaffected.
> - **Undo:** 在 Redirect URLs 里删掉这一行。/ Delete that entry from Redirect URLs.
>
> ### S4 · 雪具尺码（选填）/ Optional size on gear
> - **Who:** Claude can prepare, TA runs
> - **Depends on:** S1
> - **Where:** Supabase → SQL Editor
> - **Do:** 打开 `supabase/migrations/202612090640_listing_size.sql`，整个文件复制进去，点 Run。只加一列 `listings.size`、给两个列表视图加上这一列、加一个函数 `set_listing_size`；不改已有的函数。
>   Paste the whole of `supabase/migrations/202612090640_listing_size.sql` and click Run. It only adds the column `listings.size`, appends it to the two list views and adds the function `set_listing_size`; existing functions are not changed.
> - **Check:** `select (select count(*) from information_schema.columns where table_schema='public' and column_name='size' and table_name in ('listings','public_listings','guest_listings')) as cols, (select count(*) from pg_proc where proname='set_listing_size') as fn;` → `cols = 3, fn = 1`。然后在网站上发布/编辑雪具，表单里出现「尺码（选填）」。/ Then the post/edit form shows "Size (optional)".
> - **If skipped:** 网页和现在一样：表单里没有尺码，卡片上也没有尺码。/ The page stays as it is today: no size field, no size on cards.
> - **Undo:** 用一个新的迁移往前修（删函数、把两个视图改回没有 `size` 的版本、删列）。/ Fix forward with a new migration (drop the function, recreate both views without `size`, drop the column).
> - ⚠️ 如果 Run 报错 “cannot change name of view column” 之类：说明线上视图和历史文件不一样，什么都没改（整个文件是一个事务）。停下来告诉 TA。/ If Run fails with something like "cannot change name of view column", the live views differ from the files and nothing was changed (the file is one transaction): stop and tell her.
>
> **Paste this to Claude / 把下面这段贴给 Claude：**
>
> ```text
> Read the section "⚠️ TA / Claude 需要做的事" and the section "Rules for agents" in README.md on the puppy/dev branch.
> Do the steps in ID order (S1, S2, ...). For each step, do only what its "Do" line says, then run its "Check" and compare with the expected result.
> Stop and ask me before any step marked "TA only", and whenever a Check does not give the expected result.
> Never run files in supabase/migrations whose header says "reconstructed" or "Known gap"; the live database already has them.
> Never merge or push into main without my OK.
> When you finish, tell me which steps are done, which are waiting for me, and each Check result.
> ```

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
| `CLAUDE.md` | Points agents to the ⚠️ section and the rules below |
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

On `puppy/dev`, each change is a new file in `supabase/migrations/<YYYYMMDDHHMM>_<name>.sql` (additive and safe to re-run, ending with explicit `grant`/`revoke` lines and `notify pgrst, 'reload schema';`). A file that needs running also gets a step (S1, S2, …) in the ⚠️ section above, in the same fields. Run the SQL **before** the page that needs it goes live. Any page code that calls a new function keeps working if the SQL has not been run yet.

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

- Work on a `puppy/*` branch and merge into `puppy/dev`. Never push to `main` or rewrite history (no rebase of pushed branches, no force-push).
- Keep her style, theme, naming and voice. User text is Chinese first, with the English line next to it.
- Styling follows `docs/DESIGN-SYSTEM.md`: tokens only (colours, type sizes, radii, shadows, durations), AA contrast in both themes (hers and Frost), new CSS in its own `§name (puppy)` block, and no AI-sounding copy.
- Never use live data or the live admin from tests: no `admin_*` calls, bookings, listings, alerts, sign-ups or code requests on beforeitmelts.fyi or a preview. Previews use the production database.
- SQL is delivered as an unapplied migration file plus a step in the ⚠️ section (fields: ID · Who · Depends on · Where · Do · Check · If skipped · Undo). Say “migration written, not applied”, never “fixed”.
- Page code that needs new SQL must fall back to today's behaviour when the function is missing (PostgREST `PGRST202`).
- Run `npm run check` before merging; look at the screenshots in `test-results/page/`.
- Commit messages: short, in the existing style.
