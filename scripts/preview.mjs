#!/usr/bin/env node
// Look at this branch on your own computer. Needs only Node (no npm install).
//
//   node scripts/preview.mjs           DEMO mode: sample data kept in your browser, never her database
//   node scripts/preview.mjs --live    her real Supabase database (look only; see the warning)
//   options: --port 8080   --open (open the browser)
//
// 本地预览：默认是预览模式（示例数据，只存在你的浏览器里，不连正式数据库）。
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, normalize, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const rootPrefix = root.endsWith(sep) ? root : root + sep;
const args = process.argv.slice(2);
const live = args.includes('--live');
const open = args.includes('--open');
const portArg = args.indexOf('--port');
const port = portArg >= 0 ? Number(args[portArg + 1]) : 8080;

function page() {
  // Read on every request, so edits to index.html show after a refresh.
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  if (live) return html;
  const demo = html.replace(/^const SUPABASE_URL = '[^']*';/m, "const SUPABASE_URL = '';");
  if (demo === html) throw new Error("could not find `const SUPABASE_URL = '...';` in index.html, so DEMO mode cannot be forced");
  return demo;
}

const types = { '.html': 'text/html; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.gif': 'image/gif', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.mp4': 'video/mp4' };

const server = createServer((req, res) => {
  try {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    if (p === '/index.html') {
      res.writeHead(200, { 'content-type': types['.html'], 'cache-control': 'no-store' });
      return res.end(page());
    }
    const f = normalize(join(root, p));
    // Only files inside the repo; no hidden files (.git, .github) and no node_modules.
    if (!f.startsWith(rootPrefix) || /(^|[\\/])(\.|node_modules)/.test(f.slice(rootPrefix.length)) || !existsSync(f) || !statSync(f).isFile()) {
      res.writeHead(404); return res.end('not found');
    }
    res.writeHead(200, { 'content-type': types[extname(f).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(readFileSync(f));
  } catch (e) {
    res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' }); res.end(String(e.message || e));
  }
});

server.on('error', e => {
  if (e.code === 'EADDRINUSE') console.error(`Port ${port} is busy. Try: node scripts/preview.mjs --port ${port + 1}`);
  else console.error(e.message);
  process.exit(1);
});

server.listen(port, '127.0.0.1', () => {
  const url = `http://localhost:${port}/`;
  try { page(); } catch (e) { console.error(e.message); process.exit(1); }
  console.log('');
  if (live) {
    console.log('  ⚠️  LIVE: this page uses her REAL Supabase database (same as beforeitmelts.fyi).');
    console.log('      只看不动：不要登录、发布、预约、删除或打开管理员入口。');
    console.log('      Look only: no sign-in, listings, bookings, deletes or admin.');
  } else {
    console.log('  预览模式 DEMO: sample data, kept only in your browser. Her database is never used.');
  }
  console.log(`\n  Open ${url}\n  (Ctrl+C to stop / 按 Ctrl+C 停止)\n`);
  if (open) {
    const cmd = process.platform === 'darwin' ? ['open', [url]] : process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : ['xdg-open', [url]];
    try { spawn(cmd[0], cmd[1], { stdio: 'ignore', detached: true }).on('error', () => {}).unref(); } catch {}
  }
});
