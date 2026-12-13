# 预览截图和录屏

全部在预览模式下拍的：示例数据，没有连正式数据库，里面的名字和联系方式都是假的。

## 录屏

[walkthrough.mp4](walkthrough.mp4)（约 115 秒，手机尺寸，中文字幕）：第一次登录、雪山上的搜索卡（找什么、在哪儿取、方圆几英里、哪几天要租）、雷达、列表（筛选在上面的卡片里，带卡片图标的卡套）、分享（文字一点就复制好，下面是带二维码的小图）、朋友点开短链接直接看到这件的详情、预约、我的租赁（「把我的雪具借出去」、我租的详情、我借出的已借出和点同意、没借出去过的雪具）、从「把我的雪具借出去」发一件、我的、Frost 主题和 English、背景音乐。视频里把音乐调大了，网页里会更轻。

[walkthrough.gif](walkthrough.gif)（约 14 秒）：输地点、挑日子、整段雷达、进到列表。

## 截图（手机 390×844）

| | 她的主题 | Frost |
|---|---|---|
| 首页 | <img src="her-phone-1-landing.png" width="200"> | <img src="frost-phone-1-landing.png" width="200"> |
| 挑日子 | <img src="her-phone-9-dates.png" width="200"> | <img src="frost-phone-9-dates.png" width="200"> |
| 雷达 | <img src="her-phone-5-trip.png" width="200"> | <img src="frost-phone-5-trip.png" width="200"> |
| 找雪具 | <img src="her-phone-2-list.png" width="200"> | <img src="frost-phone-2-list.png" width="200"> |
| 预约 | <img src="her-phone-3-booking.png" width="200"> | <img src="frost-phone-3-booking.png" width="200"> |
| 我的租赁 | <img src="her-phone-6-rentals.png" width="200"> | <img src="frost-phone-6-rentals.png" width="200"> |
| 详情 | <img src="her-phone-10-details.png" width="200"> | <img src="frost-phone-10-details.png" width="200"> |
| 分享 | <img src="her-phone-12-share.png" width="200"> | <img src="frost-phone-12-share.png" width="200"> |
| 朋友点开链接 | <img src="her-phone-13-item.png" width="200"> | <img src="frost-phone-13-item.png" width="200"> |
| 我的 | <img src="her-phone-7-me.png" width="200"> | <img src="frost-phone-7-me.png" width="200"> |
| 发布 | <img src="her-phone-4-post.png" width="200"> | <img src="frost-phone-4-post.png" width="200"> |
| 发布其他物品（挑图标） | <img src="her-phone-11-post-icons.png" width="200"> | <img src="frost-phone-11-post-icons.png" width="200"> |
| 第一次登录 | <img src="her-phone-8-intro.png" width="200"> | <img src="frost-phone-8-intro.png" width="200"> |

电脑尺寸（1440×900）：同一个文件夹里的 `her-desktop-*.png`、`frost-desktop-*.png`。

宽屏（2560×1440）的搜索卡：

<img src="her-wide-1-landing.png" width="640"> <img src="frost-wide-1-landing.png" width="640">

## 重新拍

截图：`npm install && npx playwright install chromium`，然后 `node scripts/capture-preview.mjs`。
录屏用的是 helper1 的 video/record.mjs + compose.py（Playwright 录屏，ffmpeg 加字幕和音乐）。
