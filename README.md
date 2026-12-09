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

#### 🏂 找雪具和预约现在怎么用 / How finding & booking gear works now

1. ❄️ **搜地点与半径：** 打开 `#/` 是飘雪落地页「去哪滑呀？」、城市/邮编搜索框和半径选择（`方圆 10 / 25 / 50 / 100 英里`，默认 25，会和地点一起记住）。点进框里会看到「用我现在的位置」（带定位加载圈，失败时会说清原因）和 6 个「常去的地方」（Seattle、Denver、Salt Lake City、Lake Tahoe、Boston、New York），打字会从懒加载的 `geo/`（约 145 KB）里匹配美国城市、区域和 5 位邮编，按回车或点「搜索」默认选第一条。
   **Search a place & radius:** `#/` opens with falling snow, 「去哪滑呀？」, a city/ZIP box, and a radius picker (`10 / 25 / 50 / 100 mi`, default 25, remembered with the place). Focusing shows 「用我现在的位置」 (with a spinner and clear error reasons if unavailable) and 6 popular spots (Seattle, Denver, Salt Lake City, Lake Tahoe, Boston, New York); typing searches the lazy-loaded `geo/` data (~145 KB) for US cities, areas, and 5-digit ZIPs, and Enter or 搜索 picks the top match.
2. 🛰️ **雪地雷达地图：** 选好美国本土 48 州的地点后，卡片向上收起，播一段约 3.3 秒柔和放慢的雪地美国地图飞入 + 按所选半径画出的雷达圈扫描，扫过雪具时弹出小圆点并数出「附近 N 件」，随后淡入已经在底下加载好的列表。点屏幕、按任意键或点「跳过」随时跳过；开启减少动效或 10 分钟内再搜同一个地方会自动略过。
   **Radar map:** picking a lower-48 spot lifts the card away and plays a softer ~3.3 s snowy US map fly-in with a radar ring matching your chosen radius, popping dots for listings (`附近 N 件`) before fading into the list underneath. Tap, press any key, or hit 跳过 to skip; automatically skipped with reduced motion or if repeating the same place within 10 minutes.
3. 📍 **按半径分组：** 列表顶部左边是当前位置标签（如「Seattle 附近」，点一下回落地页换地方）和随时可切的距离半径（`方圆 10 / 25 / 50 / 100 英里`），右边显示「N 件可租」。雪具按所选半径分成「方圆 25 英里内」（随所选半径变化）、「远一点的」（按由近到远排）和「没写清楚在哪的」。
   **Grouped by radius:** the top row shows the near chip (e.g. `Near Seattle`, tap to switch places), the radius picker (`10 / 25 / 50 / 100 mi`), and `N available`. Listings group into Within 25 mi (matching your chosen radius), Farther (nearest first), and No location given.
4. 🎛️ **类型与筛选：** 去掉了原来的「本周」日期条，直接按类型标签切（全部 / 单板 / 双板 / 雪裤 / 雪镜 / 其他），下面一行按性别（全部 / 男 / 女）和尺码筛选（有人填了尺码才出现）；已登录用户列表底部还有「想要的那天没有？设个提醒，有货了发邮件告诉你」。
   **Tabs & filters:** the old week strip is gone. Filter by gear tabs (All / Snowboard / Ski / Pants / Goggles / Other), gender (All / Men / Women), and size (shown when any matching gear has a size); signed-in users also get a "Set an alert" link at the bottom.
5. 👀 **游客 vs 已登录（含预览模式）：** 去掉了「随便看看」按钮，未登录直接当游客浏览。已登录用户在新雪具卡片上看到名称、性别/尺码标签、日租/周末价、物主描述、昵称/城市/距离、最近 5 个可租日（更多显示「还有 N 天」）和「预约」按钮（自己的显示「编辑」）；游客看到名称、标签和描述，价格和日期提示「登录后看价格 / 可租日期」配「登录预约」（邮箱验证码和 Google 登录完都会回到当前页）。没跑可选迁移 S11 时游客看到不分组列表、雷达无点和「登录后能看到哪些离你近」；跑完 S11 后游客也能按距离分组（不显示具体英里数）并看到雷达点。预览模式（`node scripts/preview.mjs`）自带 4 件示例雪具，默认不开启 S11，提交预约和提醒时会提示「预览模式不会真的发邮件」。
   **Guests vs signed-in (and DEMO):** 「随便看看」 is gone — signed out = guest. Signed-in cards show name, gender/size badges, daily/weekend price, owner's description, owner/city/distance, next 5 open days (`N more days` if more), and 预约 (or Edit on your own). Guests see name, badges, description, 「Sign in for price / open dates」, and Sign in to book (returning to the same page after email-code or Google sign-in). Without optional S11, guests see an ungrouped list, no radar dots, and a sign-in hint; with S11, guests also get distance groups (no mile numbers) and radar dots. DEMO mode ships 4 sample listings (S11 off by default) and notes that no real emails are sent.
6. 📅 **选日子预约 → 我的租赁：** 点「预约」滑出独立弹窗（背后页面锁定），在小日历上点选任意有空的日子（可以不连着，最多 31 天，支持方向键；周末直接标周末价），已选日期变成可点 `✕` 删掉的小标签，填好「去哪滑」和可选「留句话」（右下角还能叠开「举报」），底部汇总天数和总价（如 `3 天 $75`）点「发送预约」。发完后弹窗关上、提示已提交（跑过 S8 会注明 48 小时内有效）、底栏「我的租赁」轻弹一下，申请随后出现在「我的租赁 → 我租的」，对方同意后就能在那里看到联系方式。
   **Book & track in My rentals:** tapping 预约 opens a blocking dialog (slides up on phones) with a calendar for picking any open days (non-consecutive OK, up to 31 days, arrow-key friendly, weekend prices shown). Picked days show as removable pills (`✕`), followed by Where are you riding, Add a note, and a Report link on top; the footer totals days + price (e.g. `3 days $75`) next to Send request. Sending closes the dialog, pops a toast (noting the 48-hour hold once S8 is run), bounces the 我的租赁 tab, and tracks the request under 我的租赁 → 我租的 until the owner approves and reveals contact info.
7. 🚧 **找雪具（施工中）：** 找雪具这套流程还没完全想透，后面还会继续改～接下来打算加上：地图选好地方后再选日期、一个可爱的小日历、左右切换单日的一周日期条，以及连续多天一起搜。
   **Find gear (work in progress):** the find flow isn't fully thought through yet and is still changing — coming next: picking dates right after the map search, a cute calendar, a left/right week strip for one day, and continuous multi-day search.

- 🎨 **主题微调：** 颜色、字号、圆角改成 CSS 变量（`docs/DESIGN-SYSTEM.md` 附带了完整组件清单、动效表和撤回办法）。仍保留你的墨绿、米白和橙色，只把橙色按钮字改成深绿、调深橙/灰小字、最小字号 12px，两套主题的对比度都通过了 axe 检查。删掉 `index.html` 里的「§her theme refined」就能完全还原。
  Colours, sizes and corners use CSS variables (`docs/DESIGN-SYSTEM.md` now includes the component list, motion table, and how to undo). Your pine, cream and orange stay; orange buttons use dark green text, orange/grey text is slightly darker, 12px is the minimum size, and both themes pass axe contrast checks. Delete "§her theme refined" in `index.html` to undo.
- 🌈 **雪具与状态专属色：** 每类雪具都有自己的主题色，贯穿小图标、名称、可租日标签、卡片顶条和预约弹窗顶栏（单板橙、双板蓝、雪裤绿、雪镜紫、其他芥末黄）；「我的租赁」卡片按状态着色（等回复橙、已同意绿、没约成红），分节标题带橙色 `◆`，底部当前标签和「我租的/我借出的」开关为实心橙（Frost 里是冰川蓝），顶栏和个人卡片加了柔和暖光，两套主题均通过 axe 对比度检查。
  Each gear type gets its own colour on its icon, name, open-day chips, card top strip, and booking header (snowboard orange, ski blue, pants green, goggles violet, other mustard); 我的租赁 cards tint by status (waiting orange, agreed green, not-booked red), section headers start with her orange `◆`, active bottom tab & 我租的/我借出的 switch are solid orange (glacier blue in Frost), and the top bar + profile card get a soft warm glow — 0 axe contrast issues in both themes.
- 🧭 **底部悬浮三栏：** 底部换成了悬浮三栏（找雪具 / 我的租赁 / 我的）加旁边一颗圆形 `＋`，切换时高亮滑块和页面顺着方向滑动，新预约红点放在「我的租赁」上；头像从顶栏移走了，顶栏也更纤细、按钮放大到 40px。
  Floating 3-tab bottom bar (找雪具 / 我的租赁 / 我的) with a separate round `＋`, sliding highlight and directional page slide; the new-request red dot sits on 我的租赁, the avatar left the top bar, and the top bar is slimmer with 40px buttons.
- 🤝 **我的租赁：** 用滑动开关分成「我租的」和「我借出的」（各自带数量），状态卡片带轻弹动效，所有申请统一在这里处理（编辑雪具弹窗只留跳转链接）。「我租的」含等对方回复（显示剩余小时、撤回需二次确认）、已同意（点联系方式即复制）、没约成（知道了 / 再找找）和折叠的「以前的」；「我借出的」含等你回复（同意 N 天 / 拒绝）、已借出、没约成、以前的、我的雪具和「想租的人」。小说明：「没约成」记在当时看过申请的那台设备上（数据库不保留被拒或过期的记录），换手机看不到。
  My rentals splits into 「我租的」 and 「我借出的」 via a sliding switch (with counts), animated status cards, and all request replies handled in one place (edit-gear links here). 「我租的」 has waiting (hours left, 2-tap cancel), approved (tap contact to copy), not-booked (知道了 / 再找找), and folded past items; 「我借出的」 has pending replies (同意 N 天 / 拒绝), lent out, not-booked, past, my gear, and 想租的人. Gentle note: 「没约成」 is remembered on the device that saw the request (the database doesn't keep declined/expired rows), so another phone won't show it.
- 🚧 **我的租赁（施工中）：** 「我的租赁」这块还在继续打磨，还有不少细节和边界情况没想全，有些地方可能还不太对，后面会慢慢改好～
  **My rentals (work in progress):** this part is still being worked out — lots of edge cases and design details left to polish, and some behaviours may not be fully right yet; more fixes coming soon.
- 👤 **更清爽的「我的」：** 现在只放个人卡片、提醒、设置（邮箱、语言、再看一遍介绍）、隐私和退出登录，不再混放雪具和预约。
  Profile now keeps only the profile card, alerts, settings (email, language, 再看一遍介绍), privacy, and sign-out — no gear or bookings mixed in.
- 👋 **新手小引导：** 首次登录且资料为空时，会弹出全屏四步小引导：选头像和昵称 → 选单/双板及可选段位与 i/e 标签 → 常滑区域 → 确认页后进入「找雪具」。全程由用户自己选填、随时可点「先逛逛」跳过、每个账号只出现一次，也能在「我的 → 再看一遍介绍」里回看修改；动效在减少动态效果下会立即完成。
  First-time introduction for signed-in users with an empty profile: full-screen 4-step walkthrough (avatar & name → ride + optional rank & i/e tag → usual area → recap into 找雪具). Everything is user-picked/typed, skippable anytime (先逛逛), shown once per account, and replayable prefilled from 我的 → 「再看一遍介绍」; instant under reduced motion.
- 🐻 **14 款原创头像：** 新手引导和「编辑资料」共用一套头像选择器：带相机图标和虚线框的「上传照片」、姓名首字母，外加 14 款原创滑雪与冬日小头像（粉雪团子、雪镜星星眼、小狐狸围巾、融化雪糕山、绒球毛线帽、冲刺小雪板、滚雪球企鹅、热可可棉花糖、小雪花精灵、松果小熊、缆车小方块、双板小猫、冰晶闪电、雪兔耳朵）。点选立刻保存（每个 SVG 不到 2 KB，无需改数据库），选中带外圈和轻弹动效。
  Shared avatar picker in the intro and Edit profile: a clear 「上传照片」 tile (camera icon, dashed border), initial, and 14 original winter/riding SVG avatars (<2 KB each, no DB change): Pow Puff, Goggle Spark, Slope Fox, Melting Peak, Pom-Pom Beanie, Carving Board, Pebble Waddle, Cocoa Cloud, Flake Zip, Pine Cub, Gondola Pop, Twin-Tip Kitty, Frost Bolt, and Bunny Hop. Saves immediately with a ring + settle animation.
- ➕ **发布页与小动效：** 点 `＋` 从底部升起发布页，顺着「出租什么 / 在哪交接 / 什么时候能借 / 怎么联系你」一路填完（去掉了 `01 ·` 编号）；点日历变橙色并轻弹，点「发布」跳回「我借出的」且新卡片轻弹一下，「其他物品」和描述照旧由用户自己写。隐私页、两行简洁页脚、「不许举报我」提示框、登录输入框和管理员登录也一并翻新；所有小动效在手机开启「减少动态效果」时自动关闭。
  The `＋` post page rises from the button and flows top-to-bottom (出租什么 / 在哪交接 / 什么时候能借 / 怎么联系你, no `01 ·` numbers); calendar taps turn orange with a bounce, 发布 lands on 我借出的 with a new-card bounce, and 其他物品 + descriptions stay user-typed. Privacy page, clean 2-line footer, "不许举报我" callout, sign-in input, and admin login were refreshed too; all motion stops when "reduce motion" is enabled.
- 🪟 **顺滑弹窗：** 举报、「有货提醒」、编辑资料和编辑雪具都换成了真正的弹窗，会挡住背后页面、开关有动效，手机上从底部滑出。
  Report, "tell me when", edit profile, and edit gear now use real dialogs that block the background, animate smoothly, and slide up from the bottom on phones.
- ✨ **统一组件：** 按钮、卡片、标签、输入框统一到同一套样式：一个橙色主按钮、淡橙选中标签、更圆润的卡片、输入框聚焦光晕。
  Buttons, cards, chips, tabs, badges, and fields now share one look: one orange main button, soft-orange selected chips, rounder cards, and a focus halo on inputs.
- ❄️ **Frost 主题：** 可选的冰雪配色，点小雪花切换，默认还是你的主题。
  Optional icy theme via the snowflake toggle; yours stays default.
- 🎵 **轻轻的铃铛声：** 顶栏多了个小音符图标按钮（和 `❄` 同风格，静音时会划上一道斜线），浏览器里现合成轻柔 Jingle Bells 铃铛（不用音频文件、带音量上限）。默认开启，首次在页面任意处点击或按键就渐入响起（响起前小音符会轻轻脉动，首次访问还带一个小气泡「点一下就有音乐」），切走标签页自动暂停，静音会记住。不需要的话删掉 `index.html` 里的 `§music`、`musicBtn`、`bindTop` 那行和 `BIMMusic.init()` 就好。
  Soft Jingle Bells chimes synthesized in the browser (no audio file, behind a hard volume cap) via a line-drawn note icon matching `❄` (draws a slash when muted). On by default: starts on the very first touch, click, or key anywhere (the note pulses gently with a one-time 「Tap for music」 bubble until then), pauses when hidden, and remembers mute. To undo, delete `§music`, the `musicBtn` calls, the `bindTop` line, and `BIMMusic.init()` in `index.html`.
- 📍 **地点下拉选择：** 发布表单的「交接地点」和个人资料的「常在哪（选填）」也接上了同一个城市/邮编下拉（点选会存成如 `Seattle, WA` 或 `98105 Seattle, WA`，自己手打也照常保存）。
  The post form's 「交接地点」 and profile's 「常在哪（选填）」 now share the same city/ZIP dropdown (picking saves e.g. `Seattle, WA` or `98105 Seattle, WA`; custom text still saves as typed).
- 🎿 **站点文案：** 标题、分享预览和首页都写明这里是租雪具的。
  Title, link preview, and headline now say clearly that it's for renting snow gear.
- 🧤 **雪具尺码：** 可选填的尺码栏。
  Optional size field on gear.
- 🚩 **举报入口：** 预约面板里加了「举报」链接，连到原有举报功能。
  Report link in the booking panel, using your existing report feature.
- 👂 **无障碍标签：** 补上读屏标签（邮箱、验证码、筛选按钮）。
  Screen-reader labels for email, code and filter buttons.
- 🔑 **后台免密：** 后台认你登录的账号，在名单里就直接进，不用密码；先和旧密码一起用，确认能进后再关掉密码。不是管理员的人看不到「管理员入口」。
  Admin goes by your signed-in account: on the list, you're in, no password. Runs alongside the old password first; switch the password off once you've checked. Non-admins don't see the Admin link.
- ⏳ **预约保护：** 48 小时没被同意的预约自动取消，日子重新可租；每人每小时最多约 10 次；同一人约同一件东西，物主一天只收一封邮件。
  Requests nobody accepts in 48 hours lapse and the days open again; 10 requests an hour per person; one owner email per renter and item a day.
- 👍 **一次同意：** 对方一次约好几天，物主点一次「同意」或「拒绝」全部处理。
  Several days asked at once: one tap accepts or declines them all.
- 🎟️ **下线雪卡：** 旧雪卡数据都留着，但不再显示、也不能重新上架；「其他物品」和描述照旧，都是用户自己写的。
  Old ski-pass rows are kept but no longer shown and can't go back up; 「其他物品」 and descriptions are unchanged, whatever people type.
- 🗂️ **SQL 历史：** `supabase/migrations/` 把 `claude/schema-transfer` 里每版 SQL 按时间单独存档，方便回查。
  `supabase/migrations/`: every past SQL version from `claude/schema-transfer`, one file each in order.
- 🧪 **本地测 SQL：** 不用 Supabase 账号，在电脑上就能跑一遍这些 SQL。
  A small script to replay the SQL locally, no Supabase account needed.
- ✅ **自动检查：** 推送到 `puppy/*` 时自动检查脚本语法、数据库函数、手机与电脑端打开是否报错。
  Pushes to `puppy/*` auto-check script syntax, database functions, and phone/desktop page loads.
- 🔖 **代码目录：** `index.html` 加了目录和分节注释，代码本身没动。
  Table of contents and section comments in `index.html`; code unchanged.
- 📝 **说明：** 这份 README，加上给你的 Claude 看的 `CLAUDE.md`；`main` 和 `claude/schema-transfer` 只加了 README，其余未动。
  This README and a short `CLAUDE.md` for your Claude; `main` and `claude/schema-transfer` only got a README.

### 先看一眼 / Take a look

```sh
node scripts/preview.mjs
```

👀 本地打开预览，只用示例数据，碰不到正式数据库。Mac 可双击 `preview.command`，Windows 双击 `preview.bat`。

Opens locally with sample data, away from your database. Double-click `preview.command` (Mac) or `preview.bat` (Windows).

<p>
  <img src="docs/preview/walkthrough.gif" width="240" alt="录屏：登录、看列表、打开一件雪具、换成 Frost、发布表单 / Walkthrough: sign in, list, open a listing, switch to Frost, post form">
  <img src="docs/preview/her-phone-2-list.png" width="240" alt="你的主题，列表 / Your theme, list">
  <img src="docs/preview/frost-phone-2-list.png" width="240" alt="Frost 主题，列表 / Frost theme, list">
</p>

🎬 [20 秒录屏 / 20-second video (mp4)](docs/preview/walkthrough.mp4)

📸 [全部截图：两种主题，手机和电脑 / All screenshots: both themes, phone and desktop](docs/preview/)

这些都是预览模式拍的，里面的人和联系方式是示例数据。
All of these were taken in preview mode; the people and contacts in them are sample data.

### 想用的话 / If you want to use it

如果你愿意用，挑顺手的方式就行（不用也没关系 🫶）：

Pick whichever works for you (skipping is fine too 🫶):

- 🎁 **全都要：** 把 `puppy/dev` 合进 `main`，Cloudflare 约一分钟上线。
  **All of it:** merge `puppy/dev` into `main`; Cloudflare deploys in ~1 minute.
- 🍒 **只要几样：** 告诉你的 Claude 要哪几个，用 `git cherry-pick` 挑过去。
  **Only some:** tell your Claude which ones to `git cherry-pick`.

大部分改动合过去就能用，只有几处需要后台点一下（都可选）：

Most changes work right after merging. A few optional dashboard steps:

- 🧤 **雪具尺码：** 在 Supabase SQL Editor 跑 S4。不跑也能用，只是没尺码。
  **Gear size:** run S4 in Supabase SQL Editor. Without it, the page works without sizes.
- 🔑 **后台用账号：** 网页合进 `main` 以后，跑 S5、把自己加进名单（S6）；不用密码能进了，想关掉旧密码再跑 S10。
  **Admin by account:** after the page is on `main`, run S5 and add yourself (S6); once you're in without the password, S10 switches it off.
- ⏳ **雪卡、预约过期、一次同意：** S7、S8、S9，各跑一个文件。不跑也能用，和现在一样。
  **Passes, request expiry, one-tap accept:** S7, S8, S9, one file each. Without them the page works as today.
- 🗺️ **游客按距离分组：** 跑 S11（`202612091100_guest_area.sql`），游客也能看到距离分组（不显示具体英里数）和雷达点，隐私页说明也会自动切换；不跑也能用，游客看到不分组列表、雷达无点。
  **Guest distance groups:** run S11 (`202612091100_guest_area.sql`) so guests also see distance groups (no mile numbers) and radar dots, with the privacy page wording updating automatically; without it, guests get an ungrouped list and a radar with no dots.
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

### S11 · 没登录也能按远近看（可选）/ Rough area for visitors who aren't signed in (optional)
- **Who:** Claude can prepare, TA runs
- **Depends on:** S8
- **Where:** Supabase → SQL Editor
- **Do:** 打开 `supabase/migrations/202612091100_guest_area.sql`，整个文件复制进去，点 Run。只给游客看的列表视图 `guest_listings` 加一列 `area`：城市里写的邮编的前三位（`Denver 80202` → `802`），没有邮编就是空的。城市、完整邮编、名字、价格、日期和联系方式游客还是看不到。
  Paste the whole of `supabase/migrations/202612091100_guest_area.sql` and click Run. It adds one column, `area`, to the guest view `guest_listings`: the first 3 digits of a ZIP written in the listing's city (`Denver 80202` → `802`), empty when there is none. Guests still can't see the city, the full ZIP, names, prices, dates or contacts.
- **Check:** `select count(*) from information_schema.columns where table_name='guest_listings' and column_name='area';` → `1`。然后退出登录，在首页搜一个城市：列表按「就在附近 / 一小时左右 / 远一点的」分好组，不显示具体英里数。/ Then sign out and search a city on the landing page: the list is grouped (close by / about an hour / farther), with no mile numbers.
- **If skipped:** 游客照样能搜、能看到雷达动画，但雷达上没有点，列表不分远近；登录的人照常按远近排。/ Guests can still search and see the radar, but with no dots and an ungrouped list; signed-in people get distance groups as usual.
- **Undo:** 用一个新的迁移往前修：把 `202612091020_booking_holds.sql` 里 `guest_listings` 那一段再跑一次（会去掉 `area`）。/ Fix forward: run the `guest_listings` part of `202612091020_booking_holds.sql` again (it drops `area`).
- 跑过之后，隐私政策里关于游客的那句会自动换成：「没登录的访客只能看到有哪些雪具，以及邮编前三位代表的大概区域；看不到名字、城市、日期、价格和联系方式。」不跑就不变。/ Once it has run, the privacy page's sentence about visitors switches by itself to: "Visitors who are not signed in only see which items are listed and the rough area from the first three digits of the ZIP. They cannot see names, cities, dates, prices or contacts." Without it, nothing changes.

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
mkdir -p /tmp/bim-demo && cp -r og.png version.txt next geo /tmp/bim-demo/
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
