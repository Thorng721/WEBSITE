const fs = require('fs');
const path = require('path');
const { marked } = require('marked');

const ROOT = __dirname;
const POSTS_DIR = path.join(ROOT, 'posts');
const DIST_DIR = path.join(ROOT, 'dist');
const DIST_POSTS = path.join(DIST_DIR, 'posts');
const ASSETS_SRC = path.join(ROOT, 'assets');
const ASSETS_DIST = path.join(DIST_DIR, 'assets');

function ensureDir(d) { if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true }); }
function slugify(name) { return name.replace(/\.md$/i, '').replace(/\s+/g,'-').toLowerCase(); }

ensureDir(DIST_DIR);
ensureDir(DIST_POSTS);
ensureDir(ASSETS_DIST);

// copy assets
if (fs.existsSync(ASSETS_SRC)) {
  fs.readdirSync(ASSETS_SRC).forEach(file => {
    fs.copyFileSync(path.join(ASSETS_SRC, file), path.join(ASSETS_DIST, file));
  });
}

if (!fs.existsSync(POSTS_DIR)) {
  console.error('No posts directory found. Create a `posts` folder with .md files.');
  process.exit(1);
}

const files = fs.readdirSync(POSTS_DIR).filter(f => f.toLowerCase().endsWith('.md'));
const posts = files.map(filename => {
  const full = path.join(POSTS_DIR, filename);
  const md = fs.readFileSync(full, 'utf8');
  const lines = md.split(/\r?\n/);
  let title = filename.replace(/\.md$/i,'');
  for (const l of lines) {
    const m = l.match(/^#\s+(.*)/);
    if (m) { title = m[1].trim(); break; }
  }
  const excerpt = lines.slice(1,6).join(' ').replace(/\s+/g,' ').trim().slice(0,200);
  const slug = slugify(filename);
  return { filename, title, md, excerpt, slug };
});

for (const p of posts) {
  const html = marked.parse(p.md);
  const out = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${p.title}</title>
  <link rel="stylesheet" href="../assets/style.css">
</head>
<body>
  <main class="container">
    <article>
      <h1>${p.title}</h1>
      ${html}
    </article>
    <p><a href="../index.html">← Back to home</a></p>
  </main>
</body>
</html>`;
  fs.writeFileSync(path.join(DIST_POSTS, p.slug + '.html'), out, 'utf8');
}

const listItems = posts.map(p => `<li><a href="posts/${p.slug}.html">${p.title}</a><p class="excerpt">${p.excerpt}</p></li>`).join('\n');
const indexHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>My Blog</title>
  <link rel="stylesheet" href="assets/style.css">
</head>
<body>
  <main class="container">
    <header><h1>My Blog</h1></header>
    <ul class="posts">
      ${listItems}
    </ul>
  </main>
</body>
</html>`;

fs.writeFileSync(path.join(DIST_DIR, 'index.html'), indexHtml, 'utf8');
console.log('Build complete. Output in dist/');
