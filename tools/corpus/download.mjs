import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const root = new URL('./', import.meta.url);
const directory = new URL('cache/raw/', root);
await mkdir(directory, { recursive: true });
export async function download(url) {
  const path = new URL(createHash('sha256').update(url).digest('hex') + '.txt', directory);
  if (!process.argv.includes('--force')) { try { return await readFile(path, 'utf8'); } catch { /* not cached */ } }
  const response = await fetch(url, { headers: { 'User-Agent': 'CryptoCorpus/1.0 (educational offline reading game)' }, signal: AbortSignal.timeout(25000) });
  if (!response.ok) throw new Error(`HTTP ${response.status}: ${url}`);
  const text = await response.text();
  await writeFile(path, text);
  return text;
}
if (process.argv.includes('--prefetch')) {
  const manifest = JSON.parse(await readFile(new URL('corpus_manifest.json', root), 'utf8'));
  let next = 0;
  async function worker() {
    while (next < manifest.texts.length) {
      const item = manifest.texts[next++];
      try { const text = await download(item.source === 'Project Gutenberg' ? `https://www.gutenberg.org/ebooks/${item.gutenberg_id}.txt.utf-8` : item.source_url); console.log(item.id, text.length); } catch(e) { console.log(item.id, e.message); }
    }
  }
  await Promise.all([worker(), worker(), worker()]);
}
