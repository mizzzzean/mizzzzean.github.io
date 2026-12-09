# 预览截图和录屏

全部在预览模式下拍的：示例数据，没有连正式数据库，里面的名字和联系方式都是假的。

## 录屏

[walkthrough.mp4](walkthrough.mp4)（约 93 秒，手机尺寸，中文字幕）：第一次登录的介绍、首页和方圆、搜「西雅」再挑几天、雷达、找雪具、预约弹窗、我的租赁（我租的 / 我借出的）、发布雪具、我的、Frost 主题和 English、背景音乐。视频里把音乐调大了，网页里会更轻。

[walkthrough.gif](walkthrough.gif)（约 15 秒）：首页、搜地点、挑日子、雷达。

## 截图（手机 390×844）

| | 她的主题 | Frost |
|---|---|---|
| 首页 | <img src="her-phone-1-landing.png" width="200"> | <img src="frost-phone-1-landing.png" width="200"> |
| 挑日子 | <img src="her-phone-9-dates.png" width="200"> | <img src="frost-phone-9-dates.png" width="200"> |
| 雷达 | <img src="her-phone-5-trip.png" width="200"> | <img src="frost-phone-5-trip.png" width="200"> |
| 找雪具 | <img src="her-phone-2-list.png" width="200"> | <img src="frost-phone-2-list.png" width="200"> |
| 预约 | <img src="her-phone-3-booking.png" width="200"> | <img src="frost-phone-3-booking.png" width="200"> |
| 我的租赁 | <img src="her-phone-6-rentals.png" width="200"> | <img src="frost-phone-6-rentals.png" width="200"> |
| 我的 | <img src="her-phone-7-me.png" width="200"> | <img src="frost-phone-7-me.png" width="200"> |
| 发布 | <img src="her-phone-4-post.png" width="200"> | <img src="frost-phone-4-post.png" width="200"> |
| 第一次登录 | <img src="her-phone-8-intro.png" width="200"> | <img src="frost-phone-8-intro.png" width="200"> |

电脑尺寸（1440×900）：同一个文件夹里的 `her-desktop-*.png`、`frost-desktop-*.png`。

## 重新拍

截图：`npm install && npx playwright install chromium`，然后 `node scripts/capture-preview.mjs`。
录屏用的是 helper1 的 video/record.mjs + compose.py（Playwright 录屏，ffmpeg 加字幕和音乐）。
