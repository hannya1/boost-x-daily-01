// Boost make.fun's newest posts on X — entry program (Node 22, standard library only).
// It validates POSTS.json (1 to 4 post addresses, all from one X account, each an
// x.com or twitter.com status link) and copies it to /output/POSTS.json, then exits 0.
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
for (const post of posts) {
  if (typeof post !== 'string') {
    console.error('every post in POSTS.json must be a string URL');
    process.exit(1);
  }
  const m = POST_RE.exec(post);
  if (m === null) {
    console.error(`not an X status URL: ${post}`);
    process.exit(1);
  }
  handles.add(m[2].toLowerCase());
}
if (handles.size !== 1) {
  console.error('all posts in POSTS.json must come from one X account');
  process.exit(1);
}

mkdirSync(OUTPUT_DIR, { recursive: true });
try {
  copyFileSync(join(BOT_DIR, 'POSTS.json'), join(OUTPUT_DIR, 'POSTS.json'));
} catch (err) {
  console.error(`POSTS.json could not be copied from ${BOT_DIR}: ${(err as Error).message}`);
  process.exit(1);
}
console.log(`OK: ${posts.length} post(s) from @${[...handles][0]} copied to ${OUTPUT_DIR}/POSTS.json`);
