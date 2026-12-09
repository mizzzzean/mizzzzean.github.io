#!/bin/sh
# Double-click on a Mac to preview this branch in DEMO mode. It opens the browser by itself.
# 双击打开本地预览（预览模式，不连正式数据库），会自动打开浏览器。
cd "$(dirname "$0")" || exit 1
# Finder starts with a short PATH; add the usual Node install places.
PATH="$PATH:/usr/local/bin:/opt/homebrew/bin:$HOME/.volta/bin"
if ! command -v node >/dev/null 2>&1; then
  echo ""
  echo "  这台电脑还没有装 Node.js，所以打不开预览。"
  echo "  请到 https://nodejs.org 下载安装（选 LTS 版），装好后再双击这个文件。"
  echo ""
  exit 1
fi
exec node scripts/preview.mjs "$@"
