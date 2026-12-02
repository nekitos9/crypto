import { generateCipher, transform, type Random, type Substitution } from './cipher';
import { languages, matchCase, normalize, type Language } from './languages';

export type DisplayMode = 'partial' | 'replaced' | 'cipher';
export interface Book { id: string; lang: Language; author: string; title: string; source: string; source_url: string; passages: string[] }
export interface Game {
  version: 1; language: Language; bookId: string; original: string; ciphertext: string;
  cipher: Substitution; guesses: Substitution; mode: DisplayMode; updatedAt: string; completed: boolean;
}
export const FRAGMENT_LENGTH = 2550;

export function chooseFragment(passages: string[], random: Random = Math.random, target = FRAGMENT_LENGTH): string {
  if (!passages.length) throw new Error('В произведении нет фрагментов.');
  const passage = passages[Math.floor(random() * passages.length)];
  const sentences = passage.match(/[^.!?]+[.!?]+[»”"’]?|[^.!?]+$/gu) ?? [passage];
  const starts = sentences.map((_, i) => i).filter(i => sentences.slice(i).join('').length >= target);
  const start = starts.length ? starts[Math.floor(random() * starts.length)] : 0;
  let fragment = '';
  for (let i = start; i < sentences.length && fragment.length < target; i++) fragment += sentences[i];
  return fragment.trim();
}
export function createGame(language: Language, books: Book[], random: Random = Math.random): Game {
  const available = books.filter(book => book.lang === language);
  if (!available.length) throw new Error('Не удалось найти тексты для выбранного языка.');
  const book = available[Math.floor(random() * available.length)];
  const original = normalize(chooseFragment(book.passages, random), language);
  const cipher = generateCipher(languages[language].alphabet, random);
  return { version: 1, language, bookId: book.id, original, ciphertext: transform(original, cipher), cipher, guesses: {}, mode: 'partial', updatedAt: new Date().toISOString(), completed: false };
}
export function isSolved(game: Game): boolean {
  const alphabet = languages[game.language].alphabet;
  const original = [...game.original];
  return [...game.ciphertext].every((letter, i) => !alphabet.includes(letter.toLowerCase()) || game.guesses[letter.toLowerCase()] === original[i]?.toLowerCase());
}
export function updateGame(game: Game, patch: Partial<Pick<Game, 'guesses' | 'mode'>>): Game {
  const next = { ...game, ...patch, updatedAt: new Date().toISOString() };
  next.completed = isSolved(next);
  return next;
}
export function displayLetter(letter: string, game: Game): { text: string; replaced: boolean; cipherLetter?: string } {
  const key = letter.toLowerCase();
  if (!languages[game.language].alphabet.includes(key)) return { text: letter, replaced: false };
  const guess = game.guesses[key];
  return { cipherLetter: key, replaced: game.mode !== 'cipher' && !!guess,
    text: game.mode === 'cipher' ? letter : guess ? matchCase(guess, letter) : game.mode === 'replaced' ? '#' : letter };
}
export const displayText = (game: Game) => [...game.ciphertext].map(letter => displayLetter(letter, game).text).join('');
