// يبني نسخة الكمبيوتر (ويب) ويضعها داخل الخادم: backend/Adhkar.Api/wwwroot
// الاستخدام:  npm run build:web
// ملاحظة: Expo يضع الخطوط في مسار اسمه node_modules، و.NET يستثنيه من النشر،
// فننقلها إلى assets/fonts ونعدّل المراجع في ملفات JavaScript.
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');
const target = path.join(root, '..', 'backend', 'Adhkar.Api', 'wwwroot');

fs.rmSync(dist, { recursive: true, force: true });
execSync('npx expo export --platform web --output-dir dist', { cwd: root, stdio: 'inherit' });

const from = path.join(dist, 'assets', 'node_modules');
if (fs.existsSync(from)) {
  fs.renameSync(from, path.join(dist, 'assets', 'fonts'));
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]);
  for (const f of walk(dist).filter((f) => /\.(js|html|json|css)$/.test(f))) {
    const s = fs.readFileSync(f, 'utf8');
    if (s.includes('assets/node_modules')) fs.writeFileSync(f, s.split('assets/node_modules').join('assets/fonts'));
  }
}

fs.rmSync(target, { recursive: true, force: true });
fs.cpSync(dist, target, { recursive: true });
console.log('\n✓ تم بناء نسخة الكمبيوتر ونسخها إلى backend/Adhkar.Api/wwwroot — ارفع الخادم من Visual Studio (Publish).');
