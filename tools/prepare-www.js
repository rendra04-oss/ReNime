const fs = require('fs');
const path = require('path');

const out = path.join(__dirname, '..', 'www');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

const copy = (src, dst) => {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.cpSync(src, dst, { recursive: true });
};

['index.html', 'style.css', 'app.js', 'config.js'].forEach((f) => copy(f, path.join(out, f)));
copy('assets', path.join(out, 'assets'));
copy('minigames', path.join(out, 'minigames'));
console.log('www prepared OK');
