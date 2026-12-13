# BeforeItMelts ❄️

[![Live Site](https://img.shields.io/badge/beforeitmelts.fyi-正式站-1e4d3b?style=flat-square)](https://beforeitmelts.fyi)
![Branch](https://img.shields.io/badge/puppy%2Fdev-副本-e86a2c?style=flat-square)
![Safe](https://img.shields.io/badge/正式站-未改动-2e8b57?style=flat-square)
![Theme](https://img.shields.io/badge/Frost-可选主题-4a90c2?style=flat-square)

**嘘，山上下雪了。❄️**

BeforeItMelts（https://beforeitmelts.fyi）是附近雪友按天互租雪具的小站：单板 🏂、双板 ⛷️、雪裤、雪镜 🥽 和其他物品。

物主挂出空闲日期，雪友申请后当面交接；租金在线下付，网站不经手钱。

---

## 这个分支是什么

> [!TIP]
> 🐶 我们在副本分支 `puppy/dev` 上试了些小改动 🎁，正式站一点没动。你可以随便看看，喜欢就拿走，不用也没关系。

### 和 main 比，多了什么

#### 🏂 找雪具和预约现在怎么用

1. ❄️ **地点和日子一起选：** 打开 `#/` 是飘雪落地页「去哪滑呀？」的一体搜索卡，把取货地点（「在哪儿取雪具？城市或邮编」）、半径（「在 <地点> 方圆 1 / 5 / 10 / 25 / 50 / 100 英里内取雪具」，未选前显示「这儿」，6 个按钮排在句子下面，默认 25 并随地点记住）和日期放在同一张卡里。点进搜索框会看到「用我现在的位置」（带定位加载圈，失败时会说清原因）和 6 个「常去的地方」（Seattle、Denver、Salt Lake City、Lake Tahoe、Boston、New York），如果个人资料填过「常在哪」，框下还会出现一键填入的快捷标签；打字从懒加载的 `geo/`（约 145 KB）里匹配美国城市、区域和 5 位邮编。选好地点后卡片里会展开一个从周一开始的可爱小日历，点起始和结束日期即可选好区间（你的主题是橙色，Frost 是蓝色），也能点「随便哪天 / 不选了」跳过。卡片里还有可选的「找什么」（都看 / 单板 / 双板 / 雪裤 / 雪镜 / 其他，不选就是都看），选了会带进列表的类型筛选、网址（`&gear=`，链接和分享都带着）和雷达找到的件数。搜过一次之后，从别的标签切回「找雪具」（或刷新页面）都会直接回到刚才的列表，滚动位置都不变、也不用再看雷达；已经在列表里再点一次底栏「找雪具」会滚回列表顶部；要改条件时点「换地方 / 换日子」（橙色按钮、摘要卡的「改」行或顶部胶囊条）才会回到填好上次条件的搜索卡（带 `#/find?near=…` 的链接仍直接开列表）。

2. 🛰️ **雪地雷达地图：** 每次在搜索卡选好美国本土 48 州的地点点「搜索」（搜同一个地方也会播），卡片向上收起，播一段约 4 秒的雷达动画：飞到地点约 0.8 秒，按所选半径画出的雷达指针转 2.5 圈（约 0.84 秒一圈，首次扫过雪具弹出小圆点并数出「附近 N 件」，再扫过会轻轻闪烁），再自然过渡到已在底下加载好的列表。点屏幕、按任意键或点「跳过」随时跳过；开启减少动效时自动略过。

3. 📍 **搜索摘要卡与按半径分组：** 列表最上方是一张跟着雪山配色的搜索摘要卡（你的主题里是淡松绿，Frost 里是夜蓝色，按钮保留主题强调色），显示当前取货范围（如「在 西雅图 方圆 25 英里内取」）和所选日子（没选日子显示「还没定哪几天租」）：地点行和日子行都带「改」标签可直接点（点地点聚焦输入框、点日子直接展开日历），右边是醒目的橙色主按钮「换地方 / 换日子 →」；往下滑滚过摘要卡后，顶部还会滑出一条胶囊条（`地点 · 日子 · 换`）随时点回搜索卡。筛选也都在这张卡里，卡片下面不再有单独的筛选行：两行下面是一个「25 英里」小胶囊，点开展开 `1 / 5 / 10 / 25 / 50 / 100` 英里的选择条；「换地方 / 换日子」占满一行，旁边是只有图标的「分享清单」方块；类型（全部 / 单板 / 双板 / 雪裤 / 雪镜 / 其他）一行，性别、尺码和「能在 X 用」雪场收在「更多筛选」里（点开在卡片里展开，选了几个就显示数字）。雪具分成「附近能取 N 件」（所选半径内）、「远一点的 N 件」（按由近到远排）和「没写在哪的 N 件」，件数只写在这些标题上。

4. 🎛️ **一周日期条与筛选：** 顶部回来了周一到周日的一周日期条，每天标着可租件数；点一天只看当天有空的雪具（橙色滑块滑到所选日期，再点一次看全部），点 `‹ ›` 或左右滑动切上一周/下一周，选周六直接显示周末价。连续选多天时，日期条换成可点 `✕` 取消的区间标签（如「12/12–13，2 天」），只列出这几天**全都有空**的雪具（例如选 23–25 会过滤掉只开 23 和 25、或 24 已被预约/待确认的雪具），卡片上直接算好「这 2 天一共 $80」；日历和预览模式都会拒绝中间断开的预约区间（服务器侧校验见可选迁移 S15）；随时点日期标签或摘要卡日子行的「改」会弹出「哪几天要租」小日历窗（有可租雪具的日子带小圆点；手机从底部滑出、电脑居中），点「确定」生效、「不限日子」清空，只选一天自动切回一周日期条。没匹配时推荐附近有空的日子，或提供「只看 12/12」「换几天」「设个提醒」。类型、性别（全部 / 男 / 女）、尺码下拉（按所选类型列出已有尺码）和「能在 X 用」雪场下拉都在上面的摘要卡里；雪场名在中文界面也显示英文原名（如 Crystal Mountain、Stevens Pass），只有猛犸山、帕克城、阿斯本、太阳谷、杰克逊霍尔这几个有通用中文名的显示中文，城市名照旧用中文；已登录用户列表底部也有「想要的那天没有？设个提醒，有货了发邮件告诉你」（提醒弹窗里也能选尺码）。

4b. 🧹 **更简洁（手机上元素更少、边框更粗）：** 参考 Trail Crew 的简洁风格：所有控件统一 2px 深色粗边框，卡片 2px 边框、不再有阴影；标题和按钮回到 900 / 800 的粗字重；选中的标签、分段、半径和底栏都是深色填充，橙色（Frost 里是冰川蓝）只留给每页的主按钮和底栏 `＋`。底栏不再半透明。预览模式改成标志旁一个小「预览」标签（登录页仍有完整说明）；登录后右上角不再有 EN（在「我的 › 语言」里切换），雪花主题和音乐变成无边框图标。雪具卡片只留名称（带类型颜色）、一行规格、价格（周末价在下面一小行）、一行介绍、「12/12 起 8 天有空」、物主和距离，以及描边的「预约」和分享图标（雪场、城市和 i/e 人在详情里）；预约窗只留一行「物主 · 距离 · 价格」和「选连着的几天」，日历里能借的日子是加粗描边的数字。「把我的雪具借出去」是一行描边卡片，请求卡片不再有状态标签和「详情 ›」，只用左边 4px 色条区分状态。设计说明见 `redesign/DECLUTTER-SPEC.md` 和 `docs/DESIGN-SYSTEM.md`。

5. 👀 **游客 vs 已登录（含预览模式）：** 去掉了「随便看看」按钮，未登录直接当游客浏览。已登录用户在新雪具卡片上看到名称、性别/尺码标签、日租/周末价、物主描述、昵称/城市/距离、最近 5 个可租日（更多显示「还有 N 天」）和「预约」按钮（自己的显示「编辑」）；游客看到名称、标签和描述，价格和日期提示「登录后看价格 / 可租日期」配「登录预约」（邮箱验证码和 Google 登录完都会回到当前页）；如果游客选了日期，会显示提示卡片（「12/19–20 哪些能借，登录后才看得到」，带「登录」和「先不限日子看看」按钮）而不是未按日期过滤的列表，此时也会隐藏「分享清单」。没跑可选迁移 S11 时游客看到不分组列表、雷达无点和「登录后能看到哪些离你近」；跑完 S11 后游客也能按距离分组（不显示具体英里数）并看到雷达点。预览模式（`node scripts/preview.mjs`）自带 14 件示例雪具（含单双板、雪裤、雪镜和 7 件其他物品，含西雅图附近的「雪卡卡套（臂带）」，都带尺码、部分标了可用雪场）；预览登录后「我的租赁」预置了「我租的 4 / 我借出的 3」（含等你回复 1、已借出 2）和 5 件「我的雪具」，默认不开启 S11，提交预约和提醒时会提示「预览模式不会真的发邮件」。

6. 📅 **连续选日子预约 → 我的租赁：** 点「预约」滑出独立弹窗（背后页面锁定；如果刚带日期搜过，会自动预选好那些天）。弹窗里的预约日历现在和搜索共用同一套可爱小日历（周一开始、可租日带雪具专属色小圆点、日期下方直接标周末价），支持选连续日期（点一天是单日，再点后面一天连成一段；中间有不可租的日子会轻跳提示「12/10 这天借不了，中间断开了。换一段连着的日子吧」）。下方填好「去哪滑」和可选「留句话」（右下角还能叠开「举报」），底部拆出明细（如「平日 2 天 × $30」「周末 1 天 × $40」）和平滑滚动计数的「一共 $100」，点「发送预约」后弹窗关上、提示已提交（跑过 S8 会注明 48 小时内有效）、底栏「我的租赁」轻弹一下，申请随后出现在「我的租赁 → 我租的」，对方同意后就能在那里看到联系方式。

7. 🚧 **找雪具（施工中）：** 找雪具这套流程还在继续打磨，地点+日子一体搜索卡、一周日期条和连续多天预约刚加上，细节还会继续微调～

#### ✨ 其他改动

- 🎨 **主题微调：** 颜色、字号、圆角改成 CSS 变量（`docs/DESIGN-SYSTEM.md` 附带了完整组件清单、动效表和撤回办法）。仍保留你的墨绿、米白和橙色，只把橙色按钮字改成深绿、调深橙/灰小字、最小字号 12px，两套主题的对比度都通过了 axe 检查。删掉 `index.html` 里的「§her theme refined」就能完全还原。

- 🌈 **雪具与状态专属色：** 每类雪具都有自己的主题色（单板橙、双板蓝、雪裤绿、雪镜紫、其他芥末黄），在雪具卡片上只落在小图标和名称（不再铺卡片顶条底色，日期标签保持中性色），并延续到预约弹窗顶栏和发布表单（顶栏类型名称与小图标随类型着色）；「我的租赁」卡片按状态着色（等回复橙、已同意绿、没约成红），各页与发布/隐私页分节标题带橙色 `◆`，底部当前标签和「我租的/我借出的」开关为实心橙（Frost 里是冰川蓝），发布日历的可租日为柔橙色，弹窗顶边带柔和彩条，轻提示沿用顶栏配色，顶栏和个人卡片加了柔和暖光，两套主题均通过 axe 对比度检查。

- 🧭 **底部悬浮三栏：** 底部换成了悬浮三栏（找雪具 / 我的租赁 / 我的）加旁边一颗圆形 `＋`，切换时高亮滑块跟着走，新预约红点放在「我的租赁」上；首页 `#/` 的搜索卡也会显示这条底栏（高亮「找雪具」，和「我的租赁」一样左右滑动切换；手机弹出键盘时自动收起，播雪地雷达时先淡出、列表出来再回来）。头像从顶栏移走了，顶栏也更纤细、按钮放大到 40px。

- 🎞️ **像手机 App 一样的转场：** 切换底部三栏时整页左右滑动（顶栏和底栏不动），深层页面从右侧滑入；点「预约」时雪具卡片会自然展开成预约弹窗；「我的租赁」里同意或拒绝的申请会滑到新分组；切到「我的」时头像会从底栏飞进个人卡片。不支持 View Transitions 的浏览器自动回退旧滑动，开启减少动效时全部静止。

- 🤝 **我的租赁：** 顶部新增醒目的「把我的雪具借出去」大卡片（副标题「发一件，挂出你用不上的日子」，「我租的 / 我借出的」两栏都显示，点一下直达 `#/new` 发布页）；下方用滑动开关分成「我租的」和「我借出的」（各自带数量），状态卡片带轻弹动效，所有申请统一在这里处理（编辑雪具弹窗只留跳转链接）。「我租的」含等对方回复（显示剩余小时、撤回需二次确认）、已同意（点联系方式即复制）、没约成（知道了 / 再找找）和折叠的「以前的」；「我借出的」含等你回复（同意 N 天 / 拒绝）、已借出、没约成、以前的、我的雪具和「想租的人」。小说明：「没约成」记在当时看过申请的那台设备上（数据库不保留被拒或过期的记录），换手机看不到。

- 📋 **预约详情页：** 「我的租赁」每张预约卡片都加了「详情 ›」，点开后卡片会自然展开成详情页（关闭时缩回原卡片）：带雪具专属色顶栏与四步进度条（租客：已发送 → 已同意 → 用着呢 → 还了；物主：收到了 → 同意了 → 借出去了 → 还回来了）、完整日期与大致交接区域小地图（只画州界和大概方位，不露精确地址）、价格明细与「钱当面或者私下给，网站不经手」、四条基础约定（措辞是我们先代写的，你随时可以改）与「物主写的」原描述、点一下就能复制的联系方式、存在本机的交接小清单，以及底部的操作按钮。

- 🧾 **租借规则（可选 S12）：** 跑完可选迁移 S12（`202612091300_trip_details.sql`）后，发布/编辑雪具会多出一块「租借规则（选填）」：一个空着的框，物主自己写（比如「还之前擦干就行」），可以勾选「在别的地方还」并指定归还地点、选常规取还时段（上午 / 下午 / 晚上 / 再约），都会显示在「详情 ›」里；以前勾选过的预设规则照样显示。没跑之前网页与原来完全一致。

- 🚧 **我的租赁（施工中）：** 「我的租赁」这块还在继续打磨，还有不少细节和边界情况没想全，有些地方可能还不太对，后面会慢慢改好～

- 👤 **更清爽的「我的」：** 现在只放个人卡片、提醒、设置（邮箱、语言、再看一遍介绍）、隐私和退出登录，不再混放雪具和预约。

- 👋 **新手小引导：** 首次登录且资料为空时，会弹出全屏四步小引导：选头像和昵称 → 选单/双板及可选段位与 i/e 标签 → 常滑区域 → 确认页后进入「找雪具」。全程由用户自己选填、随时可点右上角「跳过」、每个账号只出现一次，也能在「我的 → 再看一遍介绍」里回看修改；动效在减少动态效果下会立即完成。电脑上左边（手机上是顶部一条）是一幅雪山插画：远中近三层山、松树、缆车和一个滑雪的小人，雪慢慢下，两套主题各有配色；减少动态效果时画面静止。

- 🏔️ **雪山背景：** 落地页和「找雪具」的搜索卡片后面是整幅雪山（远中近三层山、松树、两端带小站房顺滑循环的缆车、滑雪的小人、慢慢飘的雪），「找雪具」列表、「我的租赁」「我的」顶栏下面是一条雪山（电脑宽屏下通栏铺满左右，页面两侧也带一抹淡淡的天空色），登录页也有一条，长页面最底下底栏后面有一道很淡的山影；换页时山不动，只有内容滑动。两套主题各有配色，减少动态效果时画面静止。

- 🐻 **54 款原创头像：** 新手引导和「我的 → 编辑资料」共用一套头像选择器：大块「上传照片」按钮、姓名首字母，外加 54 款原创可爱 SVG 小头像（同一套脸、浅色底，32 像素也认得出），按「雪地 / 动物 / 吃的 / 好玩」分四组放在可滚动面板里，顶上有快捷分组标签一键跳转。点选后小头像会飞进上方大圆框并立刻保存（每个 SVG 不到 2 KB，无需改数据库；开启减少动效时立即切换）。

- ➕ **发布页与小动效：** 点 `＋` 从底部升起全新的发布 / 编辑页：中性顶栏仅给类型名称和小图标着专属色，内置大块类型卡片、分段选择、带 `$/¥` 的醒目大价钱输入、收在一个框里的联系方式，以及底部实时显示的「已选 N 天｜$X/天」加发布/保存；电脑宽屏下表单旁边还带一张实时更新的雪具卡片预览。顺着「出租什么 / 价格 / 在哪交接 / 什么时候能借 / 怎么联系你」一路填完（去掉了 `01 ·` 编号）；内置按类型切换的「规格」卡片（单板长度/固定器等、双板长度/DIN 等、雪裤尺码/版型、雪镜尺码，带 `*` 必填；「其他物品」选一个物品头像（19 款，点选会飞进顶栏），雪鞋/头盔/手套必填尺码，需跑可选迁移 S14 生效），还多了「只能在哪些雪场用（选填）」（内置懒加载的 `geo/resorts.json`，收录美国 38 个州 236 家雪场、85 家带中文名，支持中英文搜索、空框推荐附近雪场、多选标签，榜单外的雪场也能直接输入）；雪具卡片显示「155 cm｜固定器 M」样式的关键规格，「详情 ›」里会列出全部规格和可用雪场。「什么时候能借」换上和预约同款可滑动切换月份的小日历（仍逐天点选），点「发布」跳回「我借出的」且新卡片轻弹一下，「其他物品」和描述照旧由用户自己写。隐私页、两行简洁页脚、「不许举报我」提示框、登录输入框和管理员登录也一并翻新；所有小动效在手机开启「减少动态效果」时自动关闭。

- 🪟 **顺滑弹窗：** 举报、「有货提醒」、编辑资料和编辑雪具都换成了真正的弹窗，会挡住背后页面、开关有动效，手机上从底部滑出。

- ✨ **统一组件：** 按钮、卡片、标签、输入框统一到同一套样式：一个橙色主按钮、淡橙选中标签、更圆润的卡片、输入框聚焦光晕。

- ❄️ **Frost 主题：** 可选的冰雪配色，点小雪花切换，默认还是你的主题。

- 🎵 **轻轻的铃铛声：** 顶栏多了个小音符图标按钮（和 `❄` 同风格，静音时会划上一道斜线），浏览器里现合成欢快的 Jingle Bells 铃铛（120 拍、轻轻的 swing，配拨弦低音、电钢琴「嗯-嚓」、沙锤和雪橇铃，第二遍加钟琴副旋律；不用音频文件、带音量上限）。默认开启，首次在页面任意处点击或按键就渐入响起（响起前小音符会轻轻脉动，首次访问还带一个小气泡「点一下就有音乐」），切走标签页自动暂停，静音会记住。不需要的话删掉 `index.html` 里的 `§music`、`musicBtn`、`bindTop` 那行和 `BIMMusic.init()` 就好。

- 📍 **交接地点与社区地标搜索：** 发布表单的「在哪交接」一个框支持三种填法：① 点「用我现在的位置」（自动保存最近的社区或城镇）；② 从下拉里搜城市、邮编、社区或地标（新增 `geo/spots.txt`，如「Fremont · Seattle」、University Village）；③ 自己随便手打并原样保存（如果找雪具认不出位置，可再选「再选个附近的城市」存成「自己写的（城市）」）。个人资料的「常在哪（选填）」也共用同一套搜索；游客依然只能看到邮编前三位区域。

- 🎿 **站点文案：** 标题、分享预览和首页都写明这里是租雪具的。

- 🧤 **雪具尺码：** 可选填的尺码栏。

- 🚩 **举报入口：** 预约面板里加了「举报」链接，连到原有举报功能。

- 👂 **无障碍标签：** 补上读屏标签（邮箱、验证码、筛选按钮）。

- 🔑 **后台免密：** 后台认你登录的账号，在名单里就直接进，不用密码；先和旧密码一起用，确认能进后再关掉密码。不是管理员的人看不到「管理员入口」。

- ⏳ **预约保护：** 48 小时没被同意的预约自动取消，日子重新可租；每人每小时最多约 10 次；同一人约同一件东西，物主一天只收一封邮件。

- 👍 **一次同意：** 对方一次约好几天，物主点一次「同意」或「拒绝」全部处理。

- 🎟️ **下线雪卡：** 旧雪卡数据都留着，但不再显示、也不能重新上架；「其他物品」和描述照旧，都是用户自己写的。

- 🗂️ **SQL 历史：** `supabase/migrations/` 把 `claude/schema-transfer` 里每版 SQL 按时间单独存档，方便回查。

- 🧪 **本地测 SQL：** 不用 Supabase 账号，在电脑上就能跑一遍这些 SQL。

- ✅ **自动检查：** 推送到 `puppy/*` 时自动检查脚本语法、数据库函数、手机与电脑端打开是否报错。

- 📤 **分享：** 文字为主、图片为辅。点一下「分享」（找雪具卡片、「分享清单」、我的雪具）就把文字复制好了：雪具和尺码、📍 交接地点、💰 价格（能看到时）、📅 最近有空的日子，最后一行是短链接 `/#/i/<id>`（清单是清单链接）；同时弹出面板，上面是能改的文字和「复制文字」大按钮，下面是带二维码的海报和「存图片」。手机上还有「发给朋友」，调起系统分享发文字和链接（不带图）；微信里提示回聊天粘贴文字，想发图就长按图片。短链接可直接打开该雪具的详情弹窗。

- 🚧 **分享（施工中）：** 游客点链接进来目前还看不到价格和可租日期（沿用现有游客数据库视图），微信里打开 `pages.dev` 链接的效果也还没在手机上真机测过。

- 📱 **装到主屏幕（像 App 一样打开）：** 新增 `manifest.webmanifest`、橙色 `◆` 图标（`icons/`，可用 `node scripts/build-icons.mjs` 重新生成）和轻量 `sw.js`，弱网下也能快速打开；Service Worker 不缓存 Supabase、登录或任何外部请求，联网时页面与脚本永远拉取最新，Cloudflare 无需额外配置。发完预约、发完雪具或二次访问搜完雪具后（首访前 1 分钟和弹窗开启时不打扰），底栏上方会弹出「装到主屏幕」小卡片：Android/Chrome 点「装到手机上」直装、iPhone 给两步提示（点浏览器分享 → 添加到主屏幕）、微信里提示「点右上角 `···` 选「在浏览器打开」」，已安装不显示；点「以后再说」藏 7 天，点两次永久收起。

- 🧩 **模块化拆分：** 原来的单文件 `index.html`（4,600+ 行）已拆成精简外壳 + `styles/`（6 份样式表）+ `src/`（按功能拆分的 JS 模块，含 MIT 协议的 `src/vendor/qrcodegen.js`），零构建步骤，直接静态部署和本地预览，改一个功能不用再翻几千行代码。

- 🔖 **代码目录：** 保留清晰的 `§` 分节注释，每个模块职责独立。

- 📝 **说明：** 这份 README，加上给你的 Claude 看的 `CLAUDE.md`；`main` 和 `claude/schema-transfer` 只加了 README，其余未动。

---

### 先看一眼

```sh
node scripts/preview.mjs
```

👀 在项目文件夹里运行它就会自动打开浏览器（8080 被占会自动换端口，不想自动打开就加 `--no-open`），只用示例数据，碰不到正式数据库；Mac 双击 `preview.command`、Windows 双击 `preview.bat` 也一样（没装 Node 会用中文提示安装）。

<p>
  <img src="docs/preview/walkthrough.gif" width="240" alt="14 秒动图：打字选地点与日子、4 秒雷达转 2.5 圈、进入雪具列表">
  <img src="docs/preview/her-phone-9-dates.png" width="240" alt="地点和日子一起选：展开的小日历">
  <img src="docs/preview/her-phone-2-list.png" width="240" alt="你的主题，找雪具彩色卡片">
</p>

🎬 [114 秒完整功能录屏（带中文字幕，mp4）](docs/preview/walkthrough.mp4) — 涵盖新手引导（雪山插画与 54 款头像）、雪山背景下的搜索卡与底栏、选地点/半径/日子、4 秒 2.5 圈雪地雷达、搜索摘要卡与规格/雪场标签、「换地方 / 换日子」重搜、预约弹窗、我的租赁（我租的「详情 ›」/ 我借出的「同意」）、`＋` 发布（其他物品 19 款物品头像、雪场标签、可租日）、我的、Frost / 英文切换和 120 拍背景音乐（视频里把音乐调大了，网页里会更轻）。

📸 [全部 46 张截图（两种主题、手机与电脑 11 个页面，外加 2 张 2560×1440 宽屏落地页）](docs/preview/)

这些都是预览模式拍的，里面的人和联系方式是示例数据。

---

### 想用的话

如果你愿意用，挑顺手的方式就行（不用也没关系 🫶）：

- 🎁 **全都要：** 把 `puppy/dev` 合进 `main`，Cloudflare 约一分钟上线。

- 🍒 **只要几样：** 告诉你的 Claude 要哪几个，用 `git cherry-pick` 挑过去。

大部分改动合过去就能用，只有几处需要后台点一下（都可选）：

- 🧤 **雪具尺码：** 在 Supabase SQL Editor 跑 S4（`202612090640_listing_size.sql`）。不跑也能用，只是没尺码。

- 🔑 **后台用账号：** 网页合进 `main` 以后，跑 S5（`202612091000_admin_gate_account.sql`）、把自己加进名单（S6）；不用密码能进了，想关掉旧密码再跑 S10（`202612091040_admin_gate_final.sql`）。

- ⏳ **雪卡、预约过期、一次同意：** 依次跑 S7（`202612091010_retire_pass_items.sql`）、S8（`202612091020_booking_holds.sql`）、S9（`202612091030_approve_request.sql`）。不跑也能用，和现在一样。

- 🗺️ **游客按距离分组：** 跑 S11（`202612091100_guest_area.sql`），游客也能看到距离分组（不显示具体英里数）和雷达点，隐私页说明也会自动切换；不跑也能用，游客看到不分组列表、雷达无点。

- 🧾 **租借规则：** 跑 S12（`202612091300_trip_details.sql`），发布页出现「租借规则（选填）」并显示在「详情 ›」里；不跑也能用，网页照常。

- 📏 **后台代发也存尺码：** 跑 S13（`202612091400_admin_listing_size.sql`），后台「代发一件」和编辑时填的尺码也能存上；不跑也能用，后台存雪具时跳过尺码。

- 📐 **规格：** 跑 S14（`202612091500_listing_specs.sql`），发布 / 编辑时出现「规格」卡片（单板长度和固定器尺码、双板长度和 DIN、雪裤尺码和版型等，带 * 的必填），「其他物品」要选物品头像；卡片、预约、详情、我的租赁都显示规格。不跑也能用，网页照常（没有规格卡片）。

- 📅 **预约必须连着（服务器校验）：** 跑 S15（`202612121000_book_days_consecutive.sql`，需先跑 S8），让 `book_days` 在服务器端也拒绝跳过中间日期的预约；不跑也能用，网页日历本来就只让选连着的日子。

- 🔗 **在线预览：** 在 Cloudflare 开分支预览（S2）、Supabase 加回调（S3），仅在线看分支时用到。

> [!NOTE]
> 🐾 在线预览连的是正式数据库，随便看看没关系，发布和预约留给正式站。

---

<details>
<summary>给 Claude 的详细步骤</summary>

每一步写着谁来做、先做完、在哪里、做什么、怎么确认、不做会怎样、怎么撤回。「只能你本人来」是只有你能在后台点的；「Claude 准备好，你来运行」是 Claude 准备好、你来运行；「Claude 自己就能做」是 Claude 自己就能做。长的 SQL 在 `supabase/migrations/`，这里只写文件名。

### S1 · 历史 SQL 不用再跑

- **谁来做：** Claude 自己就能做（只需检查）

- **先做完：** —

- **在哪里：** Supabase → SQL Editor

- **做什么：** 不运行任何文件。`supabase/migrations/` 里开头写着 `reconstructed from claude/schema-transfer` 或 `NOT reconstructed … Known gap` 的文件，是数据库里早就有的东西，不用再跑。

- **怎么确认：** `select count(*) from information_schema.columns where table_schema='public' and ((table_name='listings' and column_name in ('pinned','vibe')) or (table_name='alerts' and column_name='intro'));` → `3`

- **不做会怎样：** 没影响（这一步只是确认）。如果结果不是 3，说明线上数据库和历史文件不太一样，先问问 TA。

- **怎么撤回：** —

### S2 · 给 `puppy/dev` 开预览（可选）

- **谁来做：** 只能你本人来

- **先做完：** —

- **在哪里：** Cloudflare dashboard → Workers & Pages → 这个网站的项目 → Settings → Builds → Branch control

- **做什么：** 确认 “Preview branches” 包含 `puppy/dev`（或 All non-Production branches）。

- **怎么确认：** 推一次 `puppy/dev` 后，Deployments 里出现 `puppy/dev` 的部署，`https://puppy-dev.<项目名>.pages.dev/version.txt` 能打开。

- **不做会怎样：** 没有预览网址；正式网站不受影响。

- **怎么撤回：** 把 Branch control 改回原来的设置。

- 预览网址连的是正式数据库，看看没关系，发布、预约和删除留给正式网站。

### S3 · 预览上也能 Google 登录（可选）

- **谁来做：** 只能你本人来

- **先做完：** S2

- **在哪里：** Supabase dashboard → Authentication → URL Configuration → Redirect URLs

- **做什么：** Add URL → `https://puppy-dev.<项目名>.pages.dev/**`（和 S2 的预览网址同一个）。

- **怎么确认：** 在预览网址上用 Google 登录，登录完回到预览网址，而不是 beforeitmelts.fyi。

- **不做会怎样：** 预览上 Google 登录会跳回正式网站；邮箱验证码登录不受影响。

- **怎么撤回：** 在 Redirect URLs 里删掉这一行。

### S4 · 雪具尺码（选填）

- **谁来做：** Claude 准备好，你来运行

- **先做完：** S1

- **在哪里：** Supabase → SQL Editor

- **做什么：** 打开 `supabase/migrations/202612090640_listing_size.sql`，整个文件复制进去，点 Run。只加一列 `listings.size`、给两个列表视图加上这一列、加一个函数 `set_listing_size`；不改已有的函数。

- **怎么确认：** `select (select count(*) from information_schema.columns where table_schema='public' and column_name='size' and table_name in ('listings','public_listings','guest_listings')) as cols, (select count(*) from pg_proc where proname='set_listing_size') as fn;` → `cols = 3, fn = 1`。然后在网站上发布/编辑雪具，表单里出现「尺码（选填）」。

- **不做会怎样：** 网页和现在一样：表单里没有尺码，卡片上也没有尺码。

- **怎么撤回：** 用一个新的迁移往前修（删函数、把两个视图改回没有 `size` 的版本、删列）。

- 如果 Run 报错 “cannot change name of view column” 之类：说明线上视图和历史文件不一样，什么都没改（整个文件是一个事务）。先问问 TA。

### S5 · 后台认账号（第一步，旧密码还能用）

- **谁来做：** Claude 准备好，你来运行

- **先做完：** S1；`puppy/dev` 的网页已经合进 `main` 上线（现在线上的网页是不登录就调用后台函数的，跑了这个文件以后它的后台会进不去）。

- **在哪里：** Supabase → SQL Editor

- **做什么：** 打开 `supabase/migrations/202612091000_admin_gate_account.sql`，整个文件复制进去，点 Run。加一个后台名单 `admins`；登录的账号在名单里就直接进后台；旧密码暂时还能用，但每个账号 15 分钟内最多试 5 次；不登录的人不能再调用后台函数；密码至少 8 位。

- **怎么确认：** `select (select count(*) from pg_proc where proname in ('is_admin','_check_admin_pw')) as fns, (select count(*) from information_schema.routine_privileges where routine_name = 'admin_list' and grantee = 'anon') as anon_admin;` → `fns = 2, anon_admin = 0`

- **不做会怎样：** 后台和现在一样，用密码进。

- **怎么撤回：** 用一个新的迁移往前修（把 admin_* 重新给 anon、`_check_admin` 换回旧的）。

### S6 · 把自己加进后台名单

- **谁来做：** 只能你本人来（用你自己登录网站的邮箱）

- **先做完：** S5

- **在哪里：** Supabase → SQL Editor

- **做什么：** `insert into admins(user_id) select id from auth.users where email = '你的邮箱' on conflict do nothing;`

- **怎么确认：** `select count(*) from admins a join auth.users u on u.id = a.user_id where u.email = '你的邮箱';` → `1`。然后在网站上登录，点页脚的「管理员入口」，不用输密码就进了后台。

- **不做会怎样：** 你还是用密码进后台，和现在一样。

- **怎么撤回：** `delete from admins where user_id = (select id from auth.users where email = '你的邮箱');`

### S7 · 不再显示雪卡

- **谁来做：** Claude 准备好，你来运行

- **先做完：** S1

- **在哪里：** Supabase → SQL Editor

- **做什么：** 打开 `supabase/migrations/202612091010_retire_pass_items.sql`，整个文件复制进去，点 Run。雪卡（epic / ikon / summit）一行都不删，只是收起来：还在展示的下架（原来的状态存在 `listings_pass_backup`），不能再上架，「我的雪具」「我的预约」「提醒」和后台列表里都不再出现。「其他物品」和描述不动。

- **怎么确认：** `select (select count(*) from public_listings where pass_brand in ('epic','ikon','summit')) + (select count(*) from guest_listings where pass_brand in ('epic','ikon','summit')) + (select count(*) from listings where pass_brand in ('epic','ikon','summit') and status = 'active') as pass_items_shown, (select count(*) from public_listings where pass_brand = 'other') = (select count(*) from listings where pass_brand = 'other' and status = 'active') as other_all_shown;` → `pass_items_shown = 0, other_all_shown = true`。再在网站上发一件「其他物品」（自己写名字和描述），它会照常出现。

- **不做会怎样：** 网页本来就只显示雪具，看起来一样；只是数据库还会把雪卡交给网页。

- **怎么撤回：** 用一个新的迁移往前修（换回旧的函数；旧状态在 `listings_pass_backup`）。

### S8 · 预约 48 小时过期、每小时最多 10 次、邮件不重复

- **谁来做：** Claude 准备好，你来运行

- **先做完：** S4、S7（这个文件会重建两个列表视图，要用到 `size` 列和雪卡的规则）

- **在哪里：** Supabase → SQL Editor

- **做什么：** 打开 `supabase/migrations/202612091020_booking_holds.sql`，整个文件复制进去，点 Run。没被同意的预约 48 小时后自动变回可租（不用定时任务；已经在等的预约从现在算 48 小时）；每人每小时最多 10 次预约；同一个人约同一件东西，24 小时内只给物主发一封邮件。

- **怎么确认：** `select (select count(*) from information_schema.columns where table_name = 'listing_days' and column_name in ('expires_at','request_id')) as cols, (select count(*) from listing_days where status = 'pending' and expires_at is null) as pending_without_expiry, (select data_type from information_schema.routines where routine_name = 'book_days') as book_days_returns;` → `cols = 2, pending_without_expiry = 0, book_days_returns = jsonb`。之后在网站上预约，提示「等待回复，48小时内有效」。

- **不做会怎样：** 预约一直等到物主回复，和现在一样。

- **怎么撤回：** 用一个新的迁移往前修（换回旧的函数和视图；新加的列和表可以留着）。

- 如果 Run 报错 “cannot change name of view column” 之类：说明 S4 还没跑或者线上视图不一样，什么都没改。先问问 TA。

### S9 · 一次同意 / 拒绝整个预约

- **谁来做：** Claude 准备好，你来运行

- **先做完：** S8

- **在哪里：** Supabase → SQL Editor

- **做什么：** 打开 `supabase/migrations/202612091030_approve_request.sql`，整个文件复制进去，点 Run。加两个函数 `approve_request`、`decline_request`；原来一天一天的同意、拒绝还在。

- **怎么确认：** `select count(*) from pg_proc where proname in ('approve_request','decline_request');` → `2`。之后「收到的预约」里，一次约了几天的会合成一行，按钮写着「同意 N 天」。

- **不做会怎样：** 物主还是一天一个「同意」，和现在一样。

- **怎么撤回：** `drop function approve_request(uuid); drop function decline_request(uuid);`（网页会自动用回一天一天的按钮）

### S10 · 关掉后台旧密码（可选）

- **谁来做：** Claude 准备好，你来运行

- **先做完：** S6，并且你已经试过登录后不用密码能进后台

- **在哪里：** Supabase → SQL Editor

- **做什么：** 打开 `supabase/migrations/202612091040_admin_gate_final.sql`，整个文件复制进去，点 Run。以后只有后台名单里的账号能进，密码不再有用。名单是空的时候这个文件不会运行。

- **怎么确认：** `select prosrc not like '%_check_admin_pw%' as password_off from pg_proc where proname = '_check_admin';` → `true`。再登录网站进一次后台，确认还能进。

- **不做会怎样：** 账号和旧密码都能进后台。

- **怎么撤回：** 把 `202612091000_admin_gate_account.sql` 里 `_check_admin` 那一段再跑一次，密码就又能用了。

### S11 · 没登录也能按远近看（可选）

- **谁来做：** Claude 准备好，你来运行

- **先做完：** S8

- **在哪里：** Supabase → SQL Editor

- **做什么：** 打开 `supabase/migrations/202612091100_guest_area.sql`，整个文件复制进去，点 Run。只给游客看的列表视图 `guest_listings` 加一列 `area`：城市里写的邮编的前三位（`Denver 80202` → `802`），没有邮编就是空的。城市、完整邮编、名字、价格、日期和联系方式游客还是看不到。

- **怎么确认：** `select count(*) from information_schema.columns where table_name='guest_listings' and column_name='area';` → `1`。然后退出登录，在首页搜一个城市：列表按「方圆 N 英里内 / 远一点的」分好组，不显示具体英里数。

- **不做会怎样：** 游客照样能搜、能看到雷达动画，但雷达上没有点，列表不分远近；登录的人照常按远近排。

- **怎么撤回：** 用一个新的迁移往前修：把 `202612091020_booking_holds.sql` 里 `guest_listings` 那一段再跑一次（会去掉 `area`）。

- 跑过之后，隐私政策里关于游客的那句会自动换成：「没登录的访客只能看到有哪些雪具，以及邮编前三位代表的大概区域；看不到名字、城市、日期、价格和联系方式。」不跑就不变。

### S12 · 租借规则、在哪还、几点取还（可选）

- **谁来做：** Claude 准备好，你来运行

- **先做完：** S8

- **在哪里：** Supabase → SQL Editor

- **做什么：** 打开 `supabase/migrations/202612091300_trip_details.sql`，整个文件复制进去，点 Run。只是给雪具加几样选填的东西：物主自己写的租借规则、在别的地方还、一般几点取 / 还；发布雪具时多一块「租借规则（选填）」。以前跑过旧版这个文件也没关系，再跑一次就行（会把「只能选 8 条预设」的限制换成「自己写，最多 600 个字」）。表里还留着一个用不到的 `deposit` 列，网页不再用它。不改预约和同意的规则，游客看到的东西不变。

- **怎么确认：** `select count(*) from information_schema.columns where table_name='public_listings' and column_name in ('rules','deposit','return_city','pickup_slot','return_slot');` → `5`。然后在网站上发布或编辑一件雪具，能看到「租借规则（选填）」那一块。

- **不做会怎样：** 网页和现在一样：没有那一块；「我的租赁」的详情里显示物主写的介绍和「几点取、几点还，跟对方约好」。

- **怎么撤回：** 用一个新的迁移往前修（删掉 `set_listing_trip`，把 `public_listings` 和 `my_bookings` 按 `202612091020_booking_holds.sql` 再建一次，删掉新加的五列）。

### S13 · 后台代发时也存尺码（可选）

- **谁来做：** Claude 准备好，你来运行

- **先做完：** S4、S6

- **在哪里：** Supabase → SQL Editor

- **做什么：** 打开 `supabase/migrations/202612091400_admin_listing_size.sql`，整个文件复制进去，点 Run。只加一个函数 `admin_set_listing_size`：后台账号给任意一件雪具设尺码。不改表、视图和已有的函数。

- **怎么确认：** `select count(*) from pg_proc where proname = 'admin_set_listing_size';` → `1`。然后在后台「代发一件」填个尺码保存，列表里那件显示这个尺码。

- **不做会怎样：** 后台照常能代发和编辑，只是尺码存不上（自己发布的雪具不受影响，用的是 S4 的函数）。

- **怎么撤回：** `drop function admin_set_listing_size(text, uuid, text);`

### S14 · 规格和物品头像（可选）

- **谁来做：** Claude 准备好，你来运行

- **先做完：** 无（S6 跑过的话，后台代发也能存规格）

- **在哪里：** Supabase → SQL Editor

- **做什么：** 打开 `supabase/migrations/202612091500_listing_specs.sql`，整个文件复制进去，点 Run。给雪具加两样选填的东西：`specs`（每种雪具自己的几项规格，比如单板的长度、固定器尺码）和 `item_icon`（「其他物品」的物品头像）；加四个函数（存规格、后台存规格、读规格）。不改已有的表结构以外的东西，也不改列表视图和预约规则。

- **怎么确认：** `select count(*) from pg_proc where proname in ('set_listing_specs','admin_set_listing_specs','listing_specs');` → `3`。然后在网站上发布一件单板，能看到「规格」卡片，不填长度会提示「这块板多长？别人要看能不能滑」；发布后卡片上显示比如「155 cm｜固定器 M」。

- **不做会怎样：** 网页和现在一样：没有「规格」卡片，卡片上只显示以前的尺码（如果跑了 S4）。

- **怎么撤回：** `drop function listing_specs(uuid[]), set_listing_specs(uuid, jsonb, text), admin_set_listing_specs(text, uuid, jsonb, text), _set_specs(uuid, jsonb, text), _clean_specs(text, jsonb), _spec_kind(text, text); alter table listings drop column specs, drop column item_icon;`

### S15 · 服务器也检查预约日期连着（可选）

- **谁来做：** Claude 准备好，你来运行

- **先做完：** S8（`202612091020_booking_holds.sql`）

- **在哪里：** Supabase → SQL Editor

- **做什么：** 打开 `supabase/migrations/202612121000_book_days_consecutive.sql`，整个文件复制进去，点 Run。只在 `book_days` 里加一条连续日期校验：就算绕过网页直接调用，也不能约 23 和 25 却跳过 24；其余行为与 S8 完全一致（本地 PGlite 对应测试 `supabase/tests/290_book_days_consecutive.sql` 已通过）。

- **怎么确认：** `select pg_get_functiondef('book_days(uuid, date[], text)'::regprocedure) like '%要选连着的日子%';` → `true`。

- **不做会怎样：** 网页和预览模式照常只让选连着的日子，只是数据库层不额外拦截直接调用 `book_days` 的断续日期请求。

- **怎么撤回：** 重新运行 S8（`supabase/migrations/202612091020_booking_holds.sql`）即可恢复不含连续日期校验的 `book_days`。

**把下面这段贴给 Claude：**

```text
请先读 puppy/dev 分支 README.md 里的「这个分支是什么」（包括折叠里的「给 Claude 的详细步骤」）和「给 Agent 的约定」。
按编号顺序（S1, S2, ...）执行每一步：只做「做什么」里写的内容，做完立刻跑「怎么确认」并对比预期结果。
遇到标着「只能你本人来」的步骤，或「怎么确认」结果不符时，先停下来问我。
supabase/migrations 里开头写着 "reconstructed" 或 "Known gap" 的文件不要动，线上数据库里早就有了。
合并或推送到 main 之前先问我确认。
全部完成后，告诉我哪些步骤已完成、哪些在等我操作，以及每一步的确认结果。
```

</details>

---

## 工作原理

- **一个文件就是整个网站：** `index.html` 包含全部 HTML、CSS 和一段内联 `<script>`，没有构建步骤，也没有框架。

- **数据库用 Supabase：** 页面直接连 Supabase，走 `/auth/v1/*` 做登录（邮箱 6 位验证码或 Google）、游客视图 `guest_listings` 以及约 29 个数据库函数（RPC，如 `create_listing`、`book_days`、`approve_booking`）。行级安全和 RPC 控制读写权限，URL 和公开密钥写在 `index.html` 脚本开头。

- **托管在 Cloudflare Pages：** 每次推送到 `main`，Cloudflare 约一分钟后自动部署到 https://beforeitmelts.fyi。每次推 `main` 就是一次发布。

- **自动刷新：** `version.txt` 和 `index.html` 里的 `const BUILD` 存同一个版本号。已打开的页面发现 `version.txt` 更新时会自动刷新一次，两处需要一起手动更新。

- **沿用旧字段存雪具：** 网站早期租过雪卡，部分数据库列名仍叫 `pass_*`：`pass_brand` 现在存雪具类型（snowboard、ski、pants、goggles、other），`pass_product` 存「其他物品」时用户自己写的名称。

- **语言：** 默认中文，可切换英文（代码里用 `L('中文', 'English')`，选择存在 `localStorage`）。

---

## 文件一览

| 路径 | 说明 |
|---|---|
| `index.html` | 整个网站：页面结构、样式、脚本、Supabase 调用与预览模式后端 |
| `version.txt` | 版本号，用于让已打开的页面自动刷新 |
| `og.png` | 链接分享预览图（1200×630） |
| `next/index.html` | 将旧 `/next` 链接跳转到 `/` |
| `geo/` | 懒加载的美国城市/邮编索引、社区与地标（`spots.txt`）以及 236 家美国雪场列表（`resorts.json`） |
| `index.html`、`styles/`、`src/` | 网站主体：`index.html` 为极简外壳，`styles/` 放 6 份样式表，`src/` 按配置、工具、接口、数据、组件、页面拆分（零构建） |
| `manifest.webmanifest`、`sw.js`、`icons/` | 装到主屏幕（PWA）清单、Service Worker 与应用图标 |
| `supabase/migrations/` | 按执行顺序排列的数据库 SQL，历史由 `claude/schema-transfer` 整理而来（已知缺口见目录内 README） |
| `supabase/tests/` | 由 `scripts/test-migrations.mjs` 运行的 SQL 测试 |
| `CLAUDE.md` | 引导 agent 阅读「给 Claude 的详细步骤」与下方约定 |
| `scripts/`、`package.json` | 本地与 CI 检查脚本，运行网站本身不需要 |

---

## 分支说明

| 分支 | 用途 |
|---|---|
| `main` | **线上正式站。** Cloudflare Pages 自动部署到 beforeitmelts.fyi。 |
| `puppy/dev` | 帮手们的工作分支，只有你合进 `main` 才会上线。 |
| `puppy/*` | 短期功能分支，完成后合入 `puppy/dev`。 |
| `claude/schema-transfer` | 数据库 SQL：`schema.sql`（初始结构）与 `mig.sql`（每次迁移覆盖，旧版本在 git 历史里）。 |

---

## 数据库变更

数据库变更在 Supabase 后台手工执行（Supabase dashboard → SQL Editor），没有自动迁移流程。

在 `puppy/dev` 上，每次改动新增一个 `supabase/migrations/<YYYYMMDDHHMM>_<name>.sql`（增量、可重复执行，末尾带明确的 `grant`/`revoke` 和 `notify pgrst, 'reload schema';`），并在上方「给 Claude 的详细步骤」补充编号步骤（S1、S2…）。请先跑 SQL 再上线依赖它的页面；页面代码在对应函数尚未运行前也会兼容回退。

---

## 本地运行

```sh
python3 -m http.server 8000      # 然后打开 http://localhost:8000
```

这种方式连的是**正式数据库**，只浏览看看就好，不要预约、发布或注册。

**预览模式（DEMO mode）**（不连数据库，数据保存在浏览器本地）：把 `SUPABASE_URL` 设为空即可启用内置示例后端，管理员密码为 `demo1234`。

```sh
mkdir -p /tmp/bim-demo && cp -r index.html styles src og.png version.txt next geo /tmp/bim-demo/
sed "s|^const SUPABASE_URL = '.*';|const SUPABASE_URL = '';|" src/config.js > /tmp/bim-demo/src/config.js
cd /tmp/bim-demo && python3 -m http.server 8001   # http://localhost:8001
```

---

## 本地测试数据库 SQL

```sh
npm install
node scripts/test-migrations.mjs   # 在内存 Postgres 里重放 supabase/migrations，再跑 supabase/tests
```

不需要 Docker 或 Supabase 账号。它用本地桩模拟 Supabase 角色与 `auth` schema，通过表示「在本地 Postgres 桩环境通过」，不代表已在正式库验证。

---

## 自动检查（CI）

`.github/workflows/check.yml` 会在每次推送到 `puppy/*` 分支或提 PR 时自动运行（不会触发部署）。本地运行同样的检查：

```sh
npm install && npx playwright install chromium
npm run check
```

| 检查项 | 脚本 | 拦截问题 |
|---|---|---|
| 脚本语法 | `scripts/check-syntax.mjs` | 校验内联脚本与 `src/**/*.js` 语法，防止整页空白 |
| RPC 名称 | `scripts/check-rpcs.mjs` | 页面调用的 `rpc('name')` 在 `supabase/migrations` 中找不到对应 `create function`（已知缺口已在脚本内放行） |
| 迁移与测试 | `scripts/test-migrations.mjs` | SQL 无法执行或 `supabase/tests/*.sql` 断言失败 |
| 地点与雪场数据 | `scripts/test-geo.mjs` | 校验 `geo/` 与 `geo/resorts.json`（236 家美国雪场，可用 `node scripts/build-resorts.mjs` 重建）的 86 项检查 |
| 分享海报与二维码 | `scripts/test-share.mjs` | 校验单品/清单分享海报、二维码解码与 `/#/i/<id>` 短链接 |
| 装到主屏幕（PWA） | `scripts/test-pwa.mjs` | 校验 `manifest.webmanifest`、图标、`sw.js` 与「装到主屏幕」小卡片行为 |
| 页面加载 | `scripts/check-page.mjs` | 预览模式下 390×844 与 1440×900 页面/控制台报错（首页、游客态、隐私页）；阻断所有外部请求；截图存于 `test-results/page/` |

---

## 给 Agent 的约定

- 在 `puppy/*` 分支开发并合入 `puppy/dev`；`main` 只有经她同意才动。保留提交历史（不对已推送分支 rebase，不 force-push）。

- 保持她的风格、主题、命名和语气。用户可见文案中文优先，保留对应的英文切换。

- 样式遵循 `docs/DESIGN-SYSTEM.md`：只用 CSS 变量（颜色、字号、圆角、阴影、动效时长），两套主题（她的主题与 Frost）均需满足 AA 对比度，新 CSS 放在独立的 `§name (puppy)` 区块，不用 AI 味文案。

- 测试远离正式数据与正式后台：不在 beforeitmelts.fyi 或在线预览里调用 `admin_*`、预约、发布、提醒、注册或发验证码（在线预览连的是正式数据库）。

- SQL 以未应用的迁移文件交付，并同步补充「和 main 比，多了什么」与「给 Claude 的详细步骤」（字段：编号 · 谁来做 · 先做完 · 在哪里 · 做什么 · 怎么确认 · 不做会怎样 · 怎么撤回）。始终写「迁移已写、未应用」，不写「已修复」。

- 依赖新 SQL 的页面代码在函数不存在时（PostgREST `PGRST202`）必须优雅回退到当前行为。

- 合并前跑 `npm run check`，并查看 `test-results/page/` 里的截图。

- 提交信息简短，延续现有风格。
