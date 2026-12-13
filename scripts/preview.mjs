#!/usr/bin/env node
// Look at this branch on your own computer. Needs only Node (no npm install).
//
//   node scripts/preview.mjs           DEMO mode: sample data kept in your browser, never her database
//   node scripts/preview.mjs --live    her real Supabase database (look only; see the warning)
//   options: --port 8080 (first port to try; a busy port moves on to the next free one)
//            --no-open    (do not open the browser; by default it opens on Windows, macOS, Linux and WSL)
//
// 本地预览：默认是预览模式（示例数据，只存在你的浏览器里，不连正式数据库）。
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { release } from 'node:os';
import { join, extname, normalize, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const rootPrefix = root.endsWith(sep) ? root : root + sep;
const args = process.argv.slice(2);
const live = args.includes('--live');
const open = !args.includes('--no-open');   // --open is still accepted (it was the old switch)
const portArg = args.indexOf('--port');
const firstPort = portArg >= 0 ? Number(args[portArg + 1]) : 8080;
const TRIES = 20;
let port = firstPort;

function configJs() {
  // Read on every request, so edits to src/config.js show after a refresh.
  const src = readFileSync(join(root, 'src', 'config.js'), 'utf8');
  if (live) return src;
  const demo = src.replace(/^const SUPABASE_URL = '[^']*';/m, "const SUPABASE_URL = '';");
  if (demo === src) throw new Error("could not find `const SUPABASE_URL = '...';` in src/config.js, so DEMO mode cannot be forced");
  return demo;
}

const types = { '.html': 'text/html; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.gif': 'image/gif', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.mp4': 'video/mp4' };

const server = createServer((req, res) => {
  try {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    if (p === '/src/config.js') {
      res.writeHead(200, { 'content-type': types['.js'], 'cache-control': 'no-store' });
      return res.end(configJs());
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

// A busy port: try the next one, up to TRIES ports.
server.on('error', e => {
  if (e.code === 'EADDRINUSE' && port < firstPort + TRIES - 1) { port++; return server.listen(port, '127.0.0.1'); }
  if (e.code === 'EADDRINUSE') console.error(`\n  端口 ${firstPort}–${port} 都被占用了。换一个试试：node scripts/preview.mjs --port 9000\n  Ports ${firstPort}-${port} are all busy; try --port 9000.\n`);
  else console.error(e.message);
  process.exit(1);
});

// Open the default browser. Tries each command in turn until one starts.
const isWSL = process.platform === 'linux' && (!!process.env.WSL_DISTRO_NAME || /microsoft/i.test(release()));
function openers(url) {
  if (process.platform === 'win32') return [['cmd', ['/c', 'start', '""', url], { windowsVerbatimArguments: true }]];
  if (process.platform === 'darwin') return [['open', [url]]];
  // WSL: wslview if installed, else Windows' own explorer (also by full path, for WSL setups without Windows on PATH).
  if (isWSL) return [['wslview', [url]], ['explorer.exe', [url]], ['/mnt/c/Windows/explorer.exe', [url]], ['xdg-open', [url]]];
  return [['xdg-open', [url]]];
}
function openBrowser(url, list = openers(url)) {
  if (!list.length) return;
  const [cmd, argv, extra] = list[0];
  try {
    const child = spawn(cmd, argv, { stdio: 'ignore', detached: true, ...extra });
    child.on('error', () => openBrowser(url, list.slice(1)));   // command not found: next one
    child.unref();
  } catch { openBrowser(url, list.slice(1)); }
}

server.on('listening', () => {
  const url = `http://localhost:${port}/`;
  try { configJs(); } catch (e) { console.error(e.message); process.exit(1); }
  console.log('');
  if (live) {
    console.log('  ⚠️  LIVE: this page uses her REAL Supabase database (same as beforeitmelts.fyi).');
    console.log('      只看不动：不要登录、发布、预约、删除或打开管理员入口。');
    console.log('      Look only: no sign-in, listings, bookings, deletes or admin.');
  } else {
    console.log('  预览模式 DEMO: sample data, kept only in your browser. Her database is never used.');
  }
  if (port !== firstPort) console.log(`  (端口 ${firstPort} 被占用了，换成了 ${port} / port ${firstPort} was busy, using ${port})`);
  const line = open ? `已经在浏览器里打开了：${url}（没打开的话复制这个地址）` : `在浏览器里打开这个地址：${url}`;
  const bar = '='.repeat(64);
  console.log(`\n  ${bar}\n\n     👉  ${line}\n\n  ${bar}\n\n  按 Ctrl+C 停止 / Ctrl+C to stop\n`);
  if (open) openBrowser(url);
});

server.listen(port, '127.0.0.1');
