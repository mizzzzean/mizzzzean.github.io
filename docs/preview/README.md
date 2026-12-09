# 预览截图 / Preview screenshots

全部在预览模式（DEMO）下拍的：示例数据，没有连正式数据库，里面的人和联系方式都是假的。
All taken in DEMO mode: sample data, no real database, so every name and contact here is made up.

| | 你的主题 / Her theme | Frost |
|---|---|---|
| 登录 / Sign-in | <img src="her-phone-1-signin.png" width="200"> | <img src="frost-phone-1-signin.png" width="200"> |
| 列表 / List | <img src="her-phone-2-list.png" width="200"> | <img src="frost-phone-2-list.png" width="200"> |
| 打开一件 / Listing detail | <img src="her-phone-3-detail.png" width="200"> | <img src="frost-phone-3-detail.png" width="200"> |
| 发布 / Post form | <img src="her-phone-4-post.png" width="200"> | <img src="frost-phone-4-post.png" width="200"> |

电脑宽度（1440×900）/ Desktop (1440×900): `her-desktop-*.png`, `frost-desktop-*.png` in this folder.
手机是 390×844 / Phone is 390×844.

录屏 / Video: [walkthrough.mp4](walkthrough.mp4) (20 s), [walkthrough.gif](walkthrough.gif).

重新拍 / Remake: `npm install && npx playwright install chromium`, then `FFMPEG=/path/to/ffmpeg node scripts/capture-preview.mjs` (ffmpeg with libx264 for the video).
