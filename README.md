# BeforeItMelts

**嘘，山上下雪了。** BeforeItMelts（https://beforeitmelts.fyi）是附近雪友之间按天出租滑雪 / 单板装备的小网站：单板、双板、雪裤、雪镜和其他物品。物主挂出可租的日子，租的人选日子申请，物主同意后两人在线下当面交接；租金和押金在网站外面付，网站不经手钱。

BeforeItMelts is a small Chinese-language site where nearby riders rent ski and snowboard gear to each other **by the day**. An owner lists an item and the days it is free; a renter picks days and sends a request; once the owner approves, they meet in person to hand it over. Payment and deposit happen off-site; the site never handles money.

> [!IMPORTANT]
> ## ⚠️ 她需要做的事 / What Mizzzzean needs to do (Supabase & Cloudflare)
>
> 这里列出 `puppy/dev` 上的改动需要你在 Supabase 或 Cloudflare 里亲手做的事，**按顺序做**。每一步写了：在哪里、做什么、为什么、怎么确认做好了、不做会怎样。长的 SQL 放在 `supabase/migrations/`，这里只写文件名。
> Steps that changes on `puppy/dev` need from you in Supabase or Cloudflare, **in run order**: where, what, why, how to check, and what happens if you skip it. Long SQL lives in `supabase/migrations/`; this list only names the files.
>
> 1. **（Cloudflare，可选）给 `puppy/dev` 开预览 / Preview builds for `puppy/dev` (optional)**
>    在哪里：Cloudflare 后台 → Workers & Pages → 这个网站的项目 → Settings → Builds → Branch control，确认 “Preview branches” 包含 `puppy/dev`（或全部分支）。
>    为什么：这样每次推到 `puppy/dev` 都会生成预览网址 `https://puppy-dev.<项目名>.pages.dev`，上线前可以先看。
>    确认：Deployments 列表里出现 `puppy/dev` 的部署。　不做：没有预览网址；正式网站不受影响。
>    Where: Cloudflare dashboard → Workers & Pages → this site's project → Settings → Builds → Branch control; make sure “Preview branches” includes `puppy/dev` (or all branches). Why: each push to `puppy/dev` then gets a preview at `https://puppy-dev.<project>.pages.dev`. Check: a `puppy/dev` deployment shows under Deployments. If skipped: no preview link; the live site is unaffected.
>    ⚠️ 预览网页连的是正式数据库：只点点看，别在预览上下单、发布或删东西。/ The preview talks to the production database: look around, but don't book, list or delete there.
>
> 2. **（Supabase，可选，只在想在预览上登录时）把预览网址加进登录回跳 / Allow sign-in on the preview (optional)**
>    在哪里：Supabase 后台 → Authentication → URL Configuration → Redirect URLs → Add URL：`https://puppy-dev.<项目名>.pages.dev/**`（`<项目名>` 和第 1 步的预览网址一样）。
>    为什么：Google 登录完成后要跳回发起登录的网址，Supabase 只会跳回名单里的网址。
>    确认：在预览网址上点 Google 登录，登录后回到的是预览网址，不是 beforeitmelts.fyi。　不做：在预览上用 Google 登录会跳回正式网站；邮箱验证码登录不受影响。
>    Where: Supabase dashboard → Authentication → URL Configuration → Redirect URLs → Add URL: `https://puppy-dev.<project>.pages.dev/**` (same host as step 1). Why: after Google sign-in, Supabase only returns to listed URLs. Check: Google sign-in on the preview lands back on the preview, not beforeitmelts.fyi. If skipped: Google sign-in on the preview lands on the live site; email-code sign-in is unaffected.
>
> `supabase/migrations/` 里以 `reconstructed` 开头注释的文件是**已经跑过的历史 SQL**（从 `claude/schema-transfer` 的历史还原），**不要再跑**。以后新的 migration 会作为新的一步写在上面。
> Files in `supabase/migrations/` whose header says “reconstructed” are **history you already ran** (rebuilt from `claude/schema-transfer`). **Do not run them again.** New migrations will appear above as new numbered steps.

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
| `supabase/migrations/` | Database SQL in run order (being added on `puppy/dev`) |
| `scripts/` | Local checks used by CI (being added on `puppy/dev`) |

## Branches

| Branch | Role |
|---|---|
| `main` | **Live.** Cloudflare Pages deploys it to beforeitmelts.fyi. |
| `puppy/dev` | Working branch for helper changes. Nothing here is live until it is merged into `main` by the owner. |
| `puppy/*` | Short feature branches, merged into `puppy/dev`. |
| `claude/schema-transfer` | Database SQL: `schema.sql` (first schema) and `mig.sql` (overwritten with each migration; older versions are in its git history). |

## Database changes

Database changes are run **by hand in the Supabase SQL editor** (Supabase dashboard → SQL Editor). There is no automatic migration step.

On `puppy/dev`, each change is a new file in `supabase/migrations/<YYYYMMDDHHMM>_<name>.sql` (additive and safe to re-run, ending with explicit `grant`/`revoke` lines and `notify pgrst, 'reload schema';`). A file that needs running also gets a numbered step in the ⚠️ section above. Run the SQL **before** the page that needs it goes live. Any page code that calls a new function keeps working if the SQL has not been run yet.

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

## Rules for agents

- Work on a `puppy/*` branch and merge into `puppy/dev`. Never push to `main` or rewrite history (no rebase of pushed branches, no force-push).
- Keep her style, theme, naming and voice. User text is Chinese first, with the English line next to it.
- Never use live data or the live admin from tests: no `admin_*` calls, bookings, listings, alerts, sign-ups or code requests on beforeitmelts.fyi or a preview. Previews use the production database.
- SQL is delivered as an unapplied migration file plus a step in the ⚠️ section. Say “migration written, not applied”, never “fixed”.
- Page code that needs new SQL must fall back to today's behaviour when the function is missing (PostgREST `PGRST202`).
- Test in DEMO mode at phone (390×844) and desktop (1440×900) sizes before merging.
- Commit messages: short, in the existing style.
