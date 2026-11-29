// boost-x-daily entry program.
//
// The repository's whole job is its list of X posts, POSTS.json. This
// program carries that list from the bot directory to the output directory
// unchanged. Node 22, standard library only; deterministic, offline.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

class HandInError extends Error {}

const FILE = 'POSTS.json';

function envDir(name: string, fallback: string): string {
  const value = process.env[name];
  return value !== undefined && value !== '' ? value : fallback;
}

function loadPosts(botDir: string): string {
  const path = join(botDir, FILE);
  if (!existsSync(path)) {
    throw new HandInError(`POSTS.json not found at ${path}`);
  }
  let text: string;
  try {
    text = readFileSync(path, 'utf8');
  } catch (err) {
    throw new HandInError(`could not read ${path}: ${(err as Error).message}`);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (err) {
    throw new HandInError(`POSTS.json is not valid JSON: ${(err as Error).message}`);
  }
  const posts = (parsed as { posts?: unknown })?.posts;
  if (!Array.isArray(posts)) {
    throw new HandInError('POSTS.json must be an object with a "posts" array');
  }
  if (posts.length < 1 || posts.length > 4) {
    throw new HandInError(`expected 1 to 4 posts, found ${posts.length}`);
  }
  for (const entry of posts) {
    if (typeof entry !== 'string' || !entry.startsWith('https://x.com/')) {
      throw new HandInError(`entry is not an x.com post link: ${String(entry)}`);
    }
  }
  return text;
}

function emit(text: string, outDir: string): string {
  const dest = join(outDir, FILE);
  try {
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, text, 'utf8');
  } catch (err) {
    throw new HandInError(`could not write ${dest}: ${(err as Error).message}`);
  }
  return dest;
}

function main(): void {
  const botDir = envDir('MAKEFUN_BOT_DIR', '/bot');
  const outDir = envDir('MAKEFUN_OUTPUT_DIR', '/output');
  try {
    const text = loadPosts(botDir);
    const dest = emit(text, outDir);
    console.log(`handed in POSTS.json to ${dest}`);
  } catch (err) {
    if (err instanceof HandInError) {
      console.error(`error: ${err.message}`);
      process.exit(1);
    }
    throw err;
  }
}

main();
