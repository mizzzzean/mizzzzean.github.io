# BeforeItMelts

**嘘，山上下雪了。** BeforeItMelts（https://beforeitmelts.fyi）是附近雪友之间按天出租滑雪 / 单板装备的小网站：单板、双板、雪裤、雪镜和其他物品。物主挂出可租的日子，租的人选日子申请，物主同意后两人在线下当面交接；租金和押金在网站外面付，网站不经手钱。

BeforeItMelts is a small Chinese-language site where nearby riders rent ski and snowboard gear to each other **by the day**. An owner lists an item and the days it is free; a renter picks days and sends a request; once the owner approves, they meet in person to hand it over. Payment and deposit happen off-site; the site never handles money.

## 这个分支是什么 / What this branch is

几个帮手在网站的一份副本上试了些想法，都放在 `puppy/dev` 这个分支里，正式网站一点没动。喜欢哪个就拿哪个，其余的不用管。

A few of us tried some ideas on a copy of the site, all on this `puppy/dev` branch. The live site hasn't changed. Take whatever you like and leave the rest.

### 和 main 比，多了什么 / What's different from main

- 这份说明，还有一个给你的 Claude 看的 `CLAUDE.md`。
  This README, and a short `CLAUDE.md` for your Claude.
- `supabase/migrations/`：`claude/schema-transfer` 里每一版 SQL 各存一个文件，按时间排好，以后想查数据库是怎么改过来的，翻这里就行。
  `supabase/migrations/`: every past version of your SQL from `claude/schema-transfer`, one file each, in order, so the database's history is easy to look up.
- 在电脑上测数据库的小脚本，不用 Supabase 账号就能把这些 SQL 跑一遍。
  A small script that replays that SQL on your computer, no Supabase account needed.
- 每次推送到 `puppy/*` 会自动检查：脚本有没有写错、页面用到的数据库函数都在不在、手机和电脑宽度打开有没有报错。
  Each push to `puppy/*` runs a check: script syntax, that every database function the page calls exists, and that the page opens without errors at phone and desktop widths.
- `index.html` 里加了目录和分节注释，好找东西，代码本身没动。
  A table of contents and section comments in `index.html` so things are easier to find. The code itself is unchanged.
- 标题、链接预览和首页那句话直接说清楚这是租雪具的；Google 登录下面多了一个「随便看看」按钮。
  The title, link preview and headline now say it's for renting snow gear, and there's a 随便看看 button under Google sign-in.
- 颜色、字号、圆角都改成了变量（说明在 `docs/DESIGN-SYSTEM.md`）。你的主题还是墨绿、米白和橙色，但有几处看得出来：橙色按钮上的字从白色换成了深绿（白字在橙色上太难认），橙色和灰色的小字深了一点，最小字号 12px。不喜欢的话，删掉 `index.html` 里「§her theme refined」那一段就完全回到原样。
  Colours, sizes and corners are now CSS variables (see `docs/DESIGN-SYSTEM.md`). Your theme keeps its pine, cream and orange, with a few visible changes: text on the orange buttons is dark green instead of white (white on that orange was hard to read), orange and grey text is a little darker, and 12px is the smallest size. To undo it, delete the "§her theme refined" block in `index.html`.
- Frost：一套可选的冰雪配色，点雪花切换，默认还是你的主题。
  Frost: an optional icy theme behind a snowflake toggle. Yours stays the default.
- 读屏软件能读到的标签（邮箱、验证码、筛选按钮）。
  Labels that screen readers can read (email, code, filter buttons).
- 雪具可以填尺码，选填。
  An optional size on gear.
- 预约面板里有了「举报」链接，用的是你已有的举报功能。
  A Report link in the booking panel, using your existing report feature.
- 后台改成认你登录的账号：你在后台名单里就直接进，不用密码；先和旧密码一起用，确认能进以后再关掉密码。不是管理员的人看不到「管理员入口」。
  The admin page now goes by your signed-in account: if you're on the admin list you go straight in, no password. It runs alongside the old password first; once you've checked you can get in, the password can be switched off. People who aren't admins don't see the Admin link.
- 预约 48 小时内没被同意会自动取消，那几天重新可租；每人每小时最多约 10 次；同一个人约同一件东西，一天只给物主发一封邮件。
  Requests nobody accepts within 48 hours lapse and the days open again; each person can send at most 10 requests an hour; an owner gets one email per renter and item a day.
- 对方一次约了好几天，物主点一次「同意」或「拒绝」就全部处理好。
  When someone asks for several days at once, the owner accepts or declines them all with one tap.
- 旧的雪卡数据都留着，但网站和数据库都不再显示雪卡，也不能重新上架。「其他物品」和描述照旧，都是用户自己写的。
  Old ski-pass rows are kept, but neither the site nor the database shows them any more, and they can't be put back up. 「其他物品」 and descriptions are unchanged and are whatever people type.
- `main` 和 `claude/schema-transfer` 只加了 README，别的都没动。
  `main` and `claude/schema-transfer` only got a README.

### 先看一眼 / Take a look

```sh
node scripts/preview.mjs
```

在电脑上打开这个分支的网站，用的是示例数据，碰不到你的数据库。Mac 上也可以双击 `preview.command`，Windows 上双击 `preview.bat`。截图过几天放上来。

This opens the branch on your computer with sample data, away from your database. On a Mac you can double-click `preview.command`; on Windows, `preview.bat`. Screenshots will follow.

### 想用的话 / If you want to use it

- 全都要：把 `puppy/dev` 合进 `main`，Cloudflare 一分钟左右就上线。
  All of it: merge `puppy/dev` into `main`, and Cloudflare puts it live in about a minute.
- 只要几样：跟你的 Claude 说要哪几样，让它把对应的提交挑过去（`git cherry-pick`）。
  Only some: tell your Claude which ones, and it can cherry-pick those commits.

大部分改动只在网页里，合过去就能用。要在后台点一下的只有这几样，都是可选的：

Most of it lives in the page and works as soon as it's merged. A few pieces need a small step in a dashboard, all optional:

- 雪具尺码：在 Supabase 的 SQL Editor 里跑一个文件（下面的 S4）。不跑的话网页照常，只是没有尺码。
  Gear size: run one file in the Supabase SQL Editor (S4 below). Without it the page works as today, just without sizes.
- 后台用账号登录：在 SQL Editor 里跑一个文件，再把自己加进后台名单（S5、S6）；确认不用密码能进以后，想关掉旧密码再跑一个（S10，可选）。网页要先合进 `main` 再做 S5。
  Admin by account: run one file in the SQL Editor and add yourself to the admin list (S5, S6); once you can get in without the password, one more file switches the password off (S10, optional). Merge the page into `main` before S5.
- 不再显示雪卡、预约 48 小时过期和每小时限制、一次同意整个预约：各跑一个文件（S7、S8、S9，都是可选的）。不跑的话网页照常，和现在一样。
  No more ski passes, 48-hour expiry with the hourly limit, and one tap per request: one file each (S7, S8, S9, all optional). Without them the page works as it does today.
- 这个分支的在线预览网址（S2，Cloudflare），以及在预览网址上用 Google 登录（S3，Supabase）。只有想在线上看这个分支时才用得到。
  An online preview link for this branch (S2, Cloudflare) and Google sign-in on that preview (S3, Supabase). Only useful if you want to see the branch online.

在线预览连的是正式数据库，在上面随便看看没关系，发布和预约还是留给正式网站吧。

The online preview talks to your real database, so looking around there is fine; posting and booking are best left to the live site.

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

### S5 · 后台认账号（第一步，旧密码还能用）/ Admin by account, part 1 (password still works)
- **Who:** Claude can prepare, TA runs
- **Depends on:** S1；`puppy/dev` 的网页已经合进 `main` 上线（现在线上的网页是不登录就调用后台函数的，跑了这个文件以后它的后台会进不去）。/ S1, and the `puppy/dev` page already merged into `main` and live (today's live page calls the admin functions signed out, which this file stops).
- **Where:** Supabase → SQL Editor
- **Do:** 打开 `supabase/migrations/202612091000_admin_gate_account.sql`，整个文件复制进去，点 Run。加一个后台名单 `admins`；登录的账号在名单里就直接进后台；旧密码暂时还能用，但每个账号 15 分钟内最多试 5 次；不登录的人不能再调用后台函数；密码至少 8 位。
  Paste the whole of `supabase/migrations/202612091000_admin_gate_account.sql` and click Run. It adds an admin list `admins`; an account on it goes straight in; the old password still works meanwhile, with at most 5 tries per account per 15 minutes; signed-out visitors can no longer call admin functions; passwords need 8+ characters.
- **Check:** `select (select count(*) from pg_proc where proname in ('is_admin','_check_admin_pw')) as fns, (select count(*) from information_schema.routine_privileges where routine_name = 'admin_list' and grantee = 'anon') as anon_admin;` → `fns = 2, anon_admin = 0`
- **If skipped:** 后台和现在一样，用密码进。/ Admin works as today, with the password.
- **Undo:** 用一个新的迁移往前修（把 admin_* 重新给 anon、`_check_admin` 换回旧的）。/ Fix forward with a new migration (grant admin_* to anon again, restore the old `_check_admin`).

### S6 · 把自己加进后台名单 / Add yourself to the admin list
- **Who:** TA only（用你自己登录网站的邮箱 / with the email you sign in with）
- **Depends on:** S5
- **Where:** Supabase → SQL Editor
- **Do:** `insert into admins(user_id) select id from auth.users where email = '你的邮箱 / your email' on conflict do nothing;`
- **Check:** `select count(*) from admins a join auth.users u on u.id = a.user_id where u.email = '你的邮箱 / your email';` → `1`。然后在网站上登录，点页脚的「管理员入口」，不用输密码就进了后台。/ Then sign in on the site and tap 管理员入口 in the footer: you get in without typing the password.
- **If skipped:** 你还是用密码进后台，和现在一样。/ You keep using the password, as today.
- **Undo:** `delete from admins where user_id = (select id from auth.users where email = '你的邮箱 / your email');`

### S7 · 不再显示雪卡 / Retire ski passes
- **Who:** Claude can prepare, TA runs
- **Depends on:** S1
- **Where:** Supabase → SQL Editor
- **Do:** 打开 `supabase/migrations/202612091010_retire_pass_items.sql`，整个文件复制进去，点 Run。雪卡（epic / ikon / summit）一行都不删，只是收起来：还在展示的下架（原来的状态存在 `listings_pass_backup`），不能再上架，「我的雪具」「我的预约」「提醒」和后台列表里都不再出现。「其他物品」和描述不动。
  Paste the whole of `supabase/migrations/202612091010_retire_pass_items.sql` and click Run. No pass row is deleted; any still showing is hidden (old status saved in `listings_pass_backup`), none can be shown again, and passes no longer appear in My gear, My bookings, alerts or the admin list. 「其他物品」 and descriptions are untouched.
- **Check:** `select (select count(*) from public_listings where pass_brand in ('epic','ikon','summit')) + (select count(*) from guest_listings where pass_brand in ('epic','ikon','summit')) + (select count(*) from listings where pass_brand in ('epic','ikon','summit') and status = 'active') as pass_items_shown, (select count(*) from public_listings where pass_brand = 'other') = (select count(*) from listings where pass_brand = 'other' and status = 'active') as other_all_shown;` → `pass_items_shown = 0, other_all_shown = true`。再在网站上发一件「其他物品」（自己写名字和描述），它会照常出现。/ Then post an 「其他物品」 on the site with your own name and description: it shows as usual.
- **If skipped:** 网页本来就只显示雪具，看起来一样；只是数据库还会把雪卡交给网页。/ The page already shows gear only, so it looks the same; the database just still hands pass rows to the page.
- **Undo:** 用一个新的迁移往前修（换回旧的函数；旧状态在 `listings_pass_backup`）。/ Fix forward with a new migration (restore the old functions; the old status is in `listings_pass_backup`).

### S8 · 预约 48 小时过期、每小时最多 10 次、邮件不重复 / 48-hour expiry, 10 requests an hour, fewer emails
- **Who:** Claude can prepare, TA runs
- **Depends on:** S4、S7（这个文件会重建两个列表视图，要用到 `size` 列和雪卡的规则 / it rebuilds both list views with S4's `size` column and S7's pass rule）
- **Where:** Supabase → SQL Editor
- **Do:** 打开 `supabase/migrations/202612091020_booking_holds.sql`，整个文件复制进去，点 Run。没被同意的预约 48 小时后自动变回可租（不用定时任务；已经在等的预约从现在算 48 小时）；每人每小时最多 10 次预约；同一个人约同一件东西，24 小时内只给物主发一封邮件。
  Paste the whole of `supabase/migrations/202612091020_booking_holds.sql` and click Run. Unanswered requests turn back into open days after 48 hours (no scheduled job; requests already waiting get 48 hours from now); at most 10 requests per person per hour; one owner email per renter and item per 24 hours.
- **Check:** `select (select count(*) from information_schema.columns where table_name = 'listing_days' and column_name in ('expires_at','request_id')) as cols, (select count(*) from listing_days where status = 'pending' and expires_at is null) as pending_without_expiry, (select data_type from information_schema.routines where routine_name = 'book_days') as book_days_returns;` → `cols = 2, pending_without_expiry = 0, book_days_returns = jsonb`。之后在网站上预约，提示「等待回复，48小时内有效」。/ After that, booking on the site shows 「等待回复，48小时内有效」.
- **If skipped:** 预约一直等到物主回复，和现在一样。/ Requests wait until the owner answers, as today.
- **Undo:** 用一个新的迁移往前修（换回旧的函数和视图；新加的列和表可以留着）。/ Fix forward with a new migration (restore the old functions and views; the new columns and table can stay).
- 如果 Run 报错 “cannot change name of view column” 之类：说明 S4 还没跑或者线上视图不一样，什么都没改。先问问 TA。/ If Run fails with something like "cannot change name of view column", S4 hasn't run or the live views differ; nothing was changed. Ask her before going on.

### S9 · 一次同意 / 拒绝整个预约 / Accept or decline a whole request at once
- **Who:** Claude can prepare, TA runs
- **Depends on:** S8
- **Where:** Supabase → SQL Editor
- **Do:** 打开 `supabase/migrations/202612091030_approve_request.sql`，整个文件复制进去，点 Run。加两个函数 `approve_request`、`decline_request`；原来一天一天的同意、拒绝还在。
  Paste the whole of `supabase/migrations/202612091030_approve_request.sql` and click Run. Adds `approve_request` and `decline_request`; the one-day accept and decline stay.
- **Check:** `select count(*) from pg_proc where proname in ('approve_request','decline_request');` → `2`。之后「收到的预约」里，一次约了几天的会合成一行，按钮写着「同意 N 天」。/ After that, a request for several days shows as one row in 收到的预约 with a 「同意 N 天」 button.
- **If skipped:** 物主还是一天一个「同意」，和现在一样。/ Owners keep one Accept per day, as today.
- **Undo:** `drop function approve_request(uuid); drop function decline_request(uuid);`（网页会自动用回一天一天的按钮 / the page goes back to per-day buttons by itself）

### S10 · 关掉后台旧密码（可选）/ Switch off the old admin password (optional)
- **Who:** Claude can prepare, TA runs
- **Depends on:** S6，并且你已经试过登录后不用密码能进后台 / S6, and you have checked that you get into admin signed in without the password
- **Where:** Supabase → SQL Editor
- **Do:** 打开 `supabase/migrations/202612091040_admin_gate_final.sql`，整个文件复制进去，点 Run。以后只有后台名单里的账号能进，密码不再有用。名单是空的时候这个文件不会运行。
  Paste the whole of `supabase/migrations/202612091040_admin_gate_final.sql` and click Run. From then on only accounts on the admin list get in; the password no longer works. The file won't run while the list is empty.
- **Check:** `select prosrc not like '%_check_admin_pw%' as password_off from pg_proc where proname = '_check_admin';` → `true`。再登录网站进一次后台，确认还能进。/ Then sign in and open admin once more to make sure you still get in.
- **If skipped:** 账号和旧密码都能进后台。/ Both your account and the old password keep working.
- **Undo:** 把 `202612091000_admin_gate_account.sql` 里 `_check_admin` 那一段再跑一次，密码就又能用了。/ Run the `_check_admin` part of `202612091000_admin_gate_account.sql` again and the password works again.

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
