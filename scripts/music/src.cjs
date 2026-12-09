// Shared by the music scripts: the §music block of index.html (or of the file given), and playwright from this repo.
const fs = require('fs');
const path = require('path');
exports.musicSource = file => {
  const text = fs.readFileSync(file || 'index.html', 'utf8');
  const a = text.indexOf('/* ===== §music (puppy) ====='), b = text.indexOf('/* ===== end §music ===== */');
  if (a < 0 || b < 0) return text;                       // a file that holds only the module
  return text.slice(a, b + '/* ===== end §music ===== */'.length);
};
exports.chromium = () => require(require.resolve('playwright', { paths: [process.cwd(), path.join(__dirname, '..', '..')] })).chromium;
// A blank page with the module and a 🎵 button, served from localhost; nothing else loads.
exports.page = (src, extra = '') => `<!doctype html><meta charset=utf-8><body style="height:2000px"><button data-music-btn aria-pressed="false">🎵</button><p id=x>text</p>
<script>${extra}
${src}
window.BIMMusic = BIMMusic; BIMMusic.init();
document.querySelector('[data-music-btn]').onclick = () => BIMMusic.toggle();</script>`;
