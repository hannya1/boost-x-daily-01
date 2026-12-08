// Boost make.fun's newest posts on X — entry program (Node 22, standard library only).
// It validates POSTS.json (1 to 4 post addresses, all from one X account, each an
// x.com or twitter.com status link, all four distinct, no whitespace-padded entries)
// and copies it to /output/POSTS.json after verifying the copy byte-for-byte,
// then exits 0.
// The entry itself is the posts: up to 4 quote posts of @makefunai's newest posts,
// each carrying make.fun / @makefunai and the entrant's play code, plus a like on
// each answered make.fun post. Nothing this program writes is scored.
//
// Outside the grader's container, MAKEFUN_BOT_DIR and MAKEFUN_OUTPUT_DIR stand in
// for /bot and /output:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const POST_RE = /^https:\/\/(x\.com|twitter\.com)\/([A-Za-z0-9_]+)\/status\/([0-9]+)$/;

const raw = readFileSync(join(BOT_DIR, 'POSTS.json'), 'utf8');
const data: unknown = JSON.parse(raw);
if (typeof data !== 'object' || data === null || !Array.isArray((data as { posts?: unknown }).posts)) {
  console.error('POSTS.json must be an object with a "posts" array');
  process.exit(1);
}
const posts = (data as { posts: unknown[] }).posts;
if (posts.length < 1 || posts.length > 4) {
  console.error(`POSTS.json must name 1 to 4 posts, got ${posts.length}`);
  process.exit(1);
}
const handles = new Set<string>();
const seenUrls = new Set<string>();
const statusIds: string[] = [];
posts.forEach((post, index) => {
  if (typeof post !== 'string') {
    console.error(`posts[${index}] must be a string URL, got ${typeof post}`);
    process.exit(1);
  }
  if (post.trim() !== post) {
    console.error(`posts[${index}] has leading or trailing whitespace: ${JSON.stringify(post)}`);
    process.exit(1);
  }
  if (seenUrls.has(post)) {
    console.error(`posts[${index}] is a duplicate of an earlier entry: ${post}`);
    process.exit(1);
  }
  seenUrls.add(post);
  const m = POST_RE.exec(post);
  if (m === null) {
    console.error(`posts[${index}] is not an https://x.com/<handle>/status/<id> URL: ${post}`);
    process.exit(1);
  }
  handles.add(m[2].toLowerCase());
  statusIds.push(m[3]);
});
if (handles.size !== 1) {
  console.error(
    `all posts in POSTS.json must come from one X account, got ${handles.size}: ${[...handles].map((h) => '@' + h).join(', ')}`,
  );
  process.exit(1);
}
if (new Set(statusIds).size !== statusIds.length) {
  console.error('two posts in POSTS.json point at the same status id');
  process.exit(1);
}

mkdirSync(OUTPUT_DIR, { recursive: true });
const sourcePath = join(BOT_DIR, 'POSTS.json');
const targetPath = join(OUTPUT_DIR, 'POSTS.json');
try {
  copyFileSync(sourcePath, targetPath);
} catch (err) {
  console.error(`POSTS.json could not be copied from ${BOT_DIR}: ${(err as Error).message}`);
  process.exit(1);
}
// Verify the copy landed byte-for-byte, so a silent partial write is caught here.
if (readFileSync(targetPath, 'utf8') !== raw) {
  console.error(`copied POSTS.json at ${targetPath} does not match the source`);
  process.exit(1);
}
const handle = [...handles][0];
statusIds.forEach((id, index) => {
  console.log(`post ${index + 1}/${posts.length}: @${handle} status ${id} — valid`);
});
console.log(`OK: ${posts.length} post(s) from @${handle} copied to ${targetPath}`);
