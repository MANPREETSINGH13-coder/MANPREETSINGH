const fs = require('node:fs');
const path = require('node:path');

const directory = path.join(__dirname, '..', 'photos');
const manifest = path.join(directory, 'manifest.js');
fs.mkdirSync(directory, { recursive: true });

function indexPhotos() {
  const files = fs.readdirSync(directory, { withFileTypes: true })
    .filter(file => file.isFile() && !file.name.startsWith('.') && /\.(avif|webp|jpg|jpeg|png)$/i.test(file.name))
    .map(file => file.name)
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  const list = files.map(name => 'photos/' + encodeURIComponent(name));
  const source = 'window.portfolioPhotos = ' + JSON.stringify(list, null, 2) + ';\n';
  if (fs.existsSync(manifest) && fs.readFileSync(manifest, 'utf8') === source) return;
  fs.writeFileSync(manifest, source);
  console.log('Portfolio photographs:', list.length);
}

indexPhotos();
if (process.argv.includes('--watch')) {
  let timer;
  fs.watch(directory, (_, file) => {
    if (file === 'manifest.js') return;
    clearTimeout(timer);
    timer = setTimeout(indexPhotos, 400);
  });
}
