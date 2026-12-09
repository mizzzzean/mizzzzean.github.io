#!/bin/sh
# Double-click on a Mac to preview this branch in DEMO mode (needs Node: https://nodejs.org).
# 双击打开本地预览（预览模式，不连正式数据库）。
cd "$(dirname "$0")" || exit 1
node scripts/preview.mjs --open "$@"
