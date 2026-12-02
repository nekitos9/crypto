import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { load } from 'cheerio/slim';
import { download } from './download.mjs';

const root = new URL('./', import.meta.url);
const manifest = JSON.parse(await readFile(new URL('corpus_manifest.json', root), 'utf8'));
const cache = new URL('cache/', root);
await mkdir(cache, { recursive: true });
await mkdir(new URL('../../src/data/', root), { recursive: true });
const force = process.argv.includes('--force');
const rebuild = force || process.argv.includes('--rebuild');
function clean(text, lang) {
  text = text.normalize('NFC').replace(/\u00ad/g, '').replace(/\[\d+\]/g, '').replace(/[ \t\u00a0]+/g, ' ').trim();
  if (lang === 'ru') text = text.replace(/ё/g, 'е').replace(/Ё/g, 'Е');
  if (lang === 'de') text = text.replace(/ẞ/g, 'ß').replace(/ſ/g, 's');
  return text;
}
function wikiParagraphs(html, url) {
  const $ = load(html);
  const content = $('.mw-parser-output').first();
  const links = content.find('a[href]').map((_, a) => new URL($(a).attr('href'), url).href).get();
  // Some German editions use plain tables for the actual book, so only remove
  // known metadata/navigation containers, never every table indiscriminately.
  content.find('.ws-noexport, .noprint, .mw-editsection, .reference, .references, .reflist, .navbox, .toc, #toc, .catlinks, .printfooter, .licenseContainer, .licensetemplate, .ws-license, .metadata, .infobox, .sisitem, .poem, .epigraph, .epigraph2, header, footer, sup').remove();
  const paragraphs = content.find('p').map((_, p) => $(p).text()).get().map(p => p.replace(/\s+/g, ' ').trim()).filter(p => p.length > 100 && /[.!?]/.test(p) && !/Creative Commons|Wikimedia|Wikisource|Викитека|ISBN|Lizenz|Digitalisat|Herausgeber|Общественное достояние/i.test(p));
  return { paragraphs, links };
}
async function getParagraphs(item) {
  if (item.source === 'Project Gutenberg') {
    let text = await download(`https://www.gutenberg.org/ebooks/${item.gutenberg_id}.txt.utf-8`);
    text = text.replace(/^[\s\S]*?\*\*\*\s*START OF (?:THE|THIS) PROJECT GUTENBERG EBOOK[^\n]*\*\*\*/i, '').replace(/\*\*\*\s*END OF (?:THE|THIS) PROJECT GUTENBERG EBOOK[\s\S]*$/i, '');
    return text.split(/\r?\n\s*\r?\n/).map(p => p.replace(/\s+/g, ' ').trim()).filter(p => p.length > 130 && /[.!?…»”"’]$/.test(p) && !/gutenberg|contents|illustration|copyright/i.test(p));
  }
  const main = wikiParagraphs(await download(item.source_url), item.source_url);
  if (main.paragraphs.join('').length >= 12000) return main.paragraphs;
  const title = new URL(item.source_url).pathname;
  let children = [...new Set(main.links)].filter(url => {
    const parsed = new URL(url);
    const decoded = decodeURI(parsed.pathname);
    return parsed.origin === new URL(item.source_url).origin && decoded.startsWith(decodeURI(title) + '/') && !parsed.hash && !parsed.search && !/От_автора|Предисловие|Примечания|Содержание|\(ДО\)/.test(decoded);
  });
  // Disambiguation pages can link several editions of the same book. Prefer
  // modern Russian transcription, not a mixture of duplicate/old-spelling editions.
  const modernEdition = children.find(url => decodeURI(url).endsWith('(ВТ:Ё)'));
  children = modernEdition ? [modernEdition] : children.slice(0, 8);
  if (children.length) main.paragraphs = [];
  for (const child of children) {
    try { main.paragraphs.push(...wikiParagraphs(await download(child), child).paragraphs); } catch(e) { console.warn('Subpage:', e.message); }
    if (main.paragraphs.join('').length > 50000) break;
  }
  return main.paragraphs;
}
// Keep complete prose paragraphs, sample across the interior, and ship a small,
// deterministic local selection; runtime still chooses a random sentence window.
function passagesFrom(paragraphs, lang) {
  const cleanParagraphs = paragraphs.map(p => clean(p, lang));
  const trim = cleanParagraphs.length > 20 ? Math.ceil(cleanParagraphs.length * .05) : 0;
  const interior = trim ? cleanParagraphs.slice(trim, -trim) : cleanParagraphs;
  const blocks = []; let block = '';
  for (const paragraph of interior) {
    block += (block ? '\n\n' : '') + paragraph;
    if (block.length >= 3600) { blocks.push(block); block = ''; }
  }
  if (block.length >= 2550) blocks.push(block);
  return blocks.length <= 10 ? blocks : Array.from({length: 10}, (_, i) => blocks[Math.floor(i * (blocks.length - 1) / 9)]);
}
const results = new Map(); const failures = []; let next = 0;
async function worker() {
  while (next < manifest.texts.length) {
    const item = manifest.texts[next++];
    try {
      const path = new URL(`${item.id}.json`, cache);
      let passages;
      if (!rebuild) { try { passages = JSON.parse(await readFile(path, 'utf8')); } catch { /* first download */ } }
      if (!passages) {
        passages = passagesFrom(await getParagraphs(item), item.lang);
        if (!passages.length) throw new Error('No usable prose paragraphs');
        await writeFile(path, JSON.stringify(passages), 'utf8');
      }
      results.set(item.id, { id: item.id, lang: item.lang, author: item.author, title: item.title, source: item.source, source_url: item.source_url, passages });
      console.log(`${item.id}: ${passages.length} passages`);
    } catch (error) { failures.push({ id: item.id, error: error.message }); console.warn(`${item.id}: ${error.message}`); }
  }
}
await Promise.all([worker(), worker(), worker()]);
const books = manifest.texts.flatMap(item => results.has(item.id) ? [results.get(item.id)] : []);
if (['ru','en','de'].some(lang => !books.some(book => book.lang === lang))) throw new Error('Every language must have real source texts; existing output left intact.');
const output = new URL('../../src/data/corpus.json', root);
await writeFile(output, JSON.stringify(books), 'utf8');
await writeFile(new URL('preparation-report.json', root), JSON.stringify({ books: books.length, counts: Object.fromEntries(['ru','en','de'].map(lang => [lang, books.filter(b => b.lang === lang).length])), failures }, null, 2) + '\n');
console.log(`Saved ${books.length} books to ${fileURLToPath(output)}; ${failures.length} unavailable sources.`);
if (failures.length) process.exitCode = 1;
