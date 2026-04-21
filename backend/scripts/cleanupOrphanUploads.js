const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

require('dotenv').config({ quiet: true });

const UPLOADS_ROOT = path.resolve(__dirname, '..', 'uploads');
const IMAGES_ROOT = path.join(UPLOADS_ROOT, 'images');
const MD_IMAGE_RE = /!\[[^\]]*\]\(([^)\s]+)/g;

async function walk(dir) {
  const out = [];
  async function recurse(d) {
    let entries;
    try {
      entries = await fs.promises.readdir(d, { withFileTypes: true });
    } catch (err) {
      if (err.code === 'ENOENT') return;
      throw err;
    }
    for (const e of entries) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) await recurse(p);
      else if (e.isFile()) out.push(p);
    }
  }
  await recurse(dir);
  return out;
}

function extractUrlsFromContent(content) {
  const urls = new Set();
  if (!content) return urls;
  let match;
  MD_IMAGE_RE.lastIndex = 0;
  while ((match = MD_IMAGE_RE.exec(content)) !== null) {
    const url = match[1];
    if (url.startsWith('/uploads/')) urls.add(url);
  }
  return urls;
}

async function collectReferenced() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });

  const referenced = new Set();

  const [articles] = await conn.query('SELECT cover, content FROM articles');
  for (const a of articles) {
    if (typeof a.cover === 'string' && a.cover.startsWith('/uploads/')) {
      referenced.add(a.cover);
    }
    for (const url of extractUrlsFromContent(a.content)) {
      referenced.add(url);
    }
  }

  const [users] = await conn.query(
    'SELECT avatar FROM users WHERE avatar IS NOT NULL'
  );
  for (const u of users) {
    if (typeof u.avatar === 'string' && u.avatar.startsWith('/uploads/')) {
      referenced.add(u.avatar);
    }
  }

  await conn.end();
  return referenced;
}

function toPublicUrl(absolutePath) {
  const rel = path.relative(UPLOADS_ROOT, absolutePath).split(path.sep).join('/');
  return `/uploads/${rel}`;
}

function humanBytes(n) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(2)} MB`;
}

async function main() {
  const shouldDelete = process.argv.includes('--delete');

  const referenced = await collectReferenced();
  const files = await walk(IMAGES_ROOT);

  const orphans = [];
  for (const f of files) {
    const url = toPublicUrl(f);
    if (!referenced.has(url)) orphans.push(f);
  }

  console.log(`[uploads] referenced in DB: ${referenced.size}`);
  console.log(`[uploads] files on disk:    ${files.length}`);
  console.log(`[uploads] orphans:          ${orphans.length}`);

  let totalBytes = 0;
  for (const f of orphans) {
    const stat = await fs.promises.stat(f);
    totalBytes += stat.size;
    console.log(`  ${toPublicUrl(f).padEnd(50)} ${humanBytes(stat.size)}`);
  }
  console.log(`[uploads] orphan total: ${humanBytes(totalBytes)}`);

  if (!shouldDelete) {
    console.log('[uploads] dry-run only. Pass --delete to remove.');
    return;
  }
  if (orphans.length === 0) return;

  for (const f of orphans) {
    await fs.promises.unlink(f);
    console.log(`  deleted: ${toPublicUrl(f)}`);
  }
  console.log(`[uploads] removed ${orphans.length} file(s)`);
}

main().catch((err) => {
  console.error('[uploads] failed:', err.message);
  process.exit(1);
});
