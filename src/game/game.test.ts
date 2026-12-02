import { describe, expect, it } from 'vitest';
import { addReplacement, generateCipher, invert, removeReplacement, transform } from './cipher';
import { languages, normalize, type Language } from './languages';
import { createGame, chooseFragment, displayText, isSolved, updateGame, type Book } from './model';
import { frequencies } from './frequency';
import { loadGame, parseGame, saveGame, STORAGE_KEY, type StorageLike } from './persistence';
import corpus from '../data/corpus.json';
const books = corpus as Book[];
const sample = (lang: Language = 'en') => createGame(lang, books, () => .3);

describe('cipher', () => {
  for (const [lang, { alphabet }] of Object.entries(languages)) {
    it(`${lang}: bijection and no self-substitution over 100 random ciphers`, () => {
      for (let i = 0; i < 100; i++) {
        const cipher = generateCipher(alphabet);
        expect(Object.keys(cipher).join('')).toBe(alphabet);
        expect(new Set(Object.values(cipher)).size).toBe(alphabet.length);
        for (const a of alphabet) { expect(alphabet).toContain(cipher[a]); expect(cipher[a]).not.toBe(a); }
      }
    });
  }
  it('roundtrips case, umlauts and sharp s without expanding characters', () => {
    const original = 'Straße, ÄÖÜ und groß! 123 — „ẞ“.';
    const cipher = generateCipher(languages.de.alphabet, () => .2);
    const encoded = transform(original, cipher);
    expect([...encoded]).toHaveLength([...original].length);
    expect(transform(encoded, invert(cipher))).toBe(original);
    expect(encoded.replace(/\p{L}/gu, '')).toBe(original.replace(/\p{L}/gu, ''));
  });
  it('normalizes only supported variants', () => {
    expect(normalize('Ёж ёлка', 'ru')).toBe('Еж елка');
    expect(normalize('Ä ä ö ü ß ẞ ſ', 'de')).toBe('Ä ä ö ü ß ß s');
  });
  it('accepts arbitrary hypotheses, replaces one source, rejects duplicate targets', () => {
    expect(addReplacement({}, 'А', 'О', languages.ru.alphabet)).toEqual({ mapping: { а: 'о' } });
    expect(addReplacement({ a: 'b' }, 'a', 'c', languages.en.alphabet)).toEqual({ mapping: { a: 'c' } });
    expect(addReplacement({ a: 'b' }, 'c', 'b', languages.en.alphabet).error).toContain('уже используется');
    expect(addReplacement({}, 'a', 'a', languages.en.alphabet).mapping).toEqual({ a: 'a' });
    expect(addReplacement({}, 'ab', 'c', languages.en.alphabet).error).toBeTruthy();
    expect(removeReplacement({ a: 'b', c: 'd' }, 'a')).toEqual({ c: 'd' });
  });
});
describe('game', () => {
  it('keeps punctuation and masks only unmapped letters', () => {
    const game = { ...sample(), ciphertext: 'Ab, a! 12', guesses: { a: 'x' } };
    expect(displayText(game)).toBe('Xb, x! 12');
    expect(displayText({ ...game, mode: 'replaced' })).toBe('X#, x! 12');
    expect(displayText({ ...game, mode: 'cipher' })).toBe('Ab, a! 12');
  });
  it('requires all occurring letters to be correct, independent of display mode', () => {
    const game = sample();
    expect(isSolved(game)).toBe(false);
    const guesses = invert(game.cipher);
    const used = new Set(game.ciphertext.toLowerCase().replace(/[^a-z]/g, ''));
    for (const key of Object.keys(guesses)) if (!used.has(key)) delete guesses[key];
    expect(updateGame(game, { guesses, mode: 'cipher' }).completed).toBe(true);
    delete guesses[[...used][0]];
    expect(updateGame(game, { guesses }).completed).toBe(false);
  });
  it('does not mark even a complete wrong bijection as victory', () => {
    const game = sample();
    expect(updateGame(game, { guesses: Object.fromEntries([...languages.en.alphabet].map(a => [a,a])) }).completed).toBe(false);
  });
  it('counts ciphertext frequencies case-insensitively, excluding punctuation', () => {
    expect(frequencies('Aaa, BB! äßß 123', languages.de.alphabet)).toEqual([
      { letter: 'a', count: 3, percent: 37.5 }, { letter: 'b', count: 2, percent: 25 }, { letter: 'ß', count: 2, percent: 25 }, { letter: 'ä', count: 1, percent: 12.5 },
    ]);
    expect(frequencies('123?!', languages.en.alphabet)).toEqual([]);
  });
  it('selects sentence-bounded fragments and is reproducible with an injected RNG', () => {
    expect(chooseFragment(['First sentence. Second sentence! Third sentence?'], () => 0, 22)).toBe('First sentence. Second sentence!');
    expect(sample().ciphertext).toBe(sample().ciphertext);
  });
  it('ships playable real literature for all languages', () => {
    for (const book of books) {
      expect(book.passages.every(passage => passage.length >= 2550)).toBe(true);
      expect(createGame(book.lang, [book], () => 0).original.length).toBeGreaterThanOrEqual(2500);
    }
    for (const language of Object.keys(languages) as Language[]) {
      expect(books.filter(b => b.lang === language).length).toBeGreaterThan(1);
      for (let n = 0; n < 15; n++) {
        const game = createGame(language, books);
        expect(game.original.length).toBeGreaterThanOrEqual(2500);
        expect(game.original).not.toMatch(/Creative Commons|Project Gutenberg|Wikimedia|ISBN|Викитека|Lizenz/);
        expect(transform(game.ciphertext, invert(game.cipher))).toBe(game.original);
      }
    }
  });
});
describe('persistence', () => {
  const memory = (): StorageLike => { const map = new Map<string, string>(); return { getItem: k => map.get(k) ?? null, setItem: (k,v) => { map.set(k,v); } }; };
  it('restores the exact fragment, cipher, replacements and mode', () => {
    const storage = memory(); const game = updateGame(sample('de'), { guesses: { a: 'ä' }, mode: 'replaced' });
    expect(saveGame(storage, game)).toBeUndefined(); expect(loadGame(storage).game).toEqual(game);
    expect(storage.getItem(STORAGE_KEY)).toBeTruthy();
  });
  it('preserves completion so it is not offered as unfinished', () => {
    const game = sample(); const won = updateGame(game, { guesses: invert(game.cipher) });
    expect(parseGame(JSON.stringify(won))?.completed).toBe(true);
  });
  it('rejects corrupted and incompatible state', () => {
    for (const value of ['{', 'null', '{}', JSON.stringify({ ...sample(), version: 9 }), JSON.stringify({ ...sample(), language: 'toString' }), JSON.stringify({ ...sample(), guesses: { a: 'c', b: 'c' } }), JSON.stringify({ ...sample(), ciphertext: 'tampered' }), JSON.stringify({ ...sample(), completed: true })]) expect(parseGame(value)).toBeNull();
  });
  it('reports unavailable storage without throwing', () => {
    const storage = { getItem: () => { throw Error('blocked'); }, setItem: () => { throw Error('quota'); } };
    expect(loadGame(storage).error).toBeTruthy(); expect(saveGame(storage, sample())).toBeTruthy();
  });
});
