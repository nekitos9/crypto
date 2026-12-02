import { languages } from './languages';
import { isSolved, type Game } from './model';
import { transform } from './cipher';
export const STORAGE_KEY = 'crypto.game.v1';
export interface StorageLike { getItem(key: string): string | null; setItem(key: string, value: string): void }
const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
export function parseGame(raw: string): Game | null {
  try {
    const g: unknown = JSON.parse(raw);
    if (!isRecord(g) || g.version !== 1 || typeof g.language !== 'string' || !Object.hasOwn(languages, g.language)) return null;
    const alphabet = languages[g.language as keyof typeof languages].alphabet;
    if (typeof g.bookId !== 'string' || typeof g.original !== 'string' || !g.original.length || g.original.length > 20000 || typeof g.ciphertext !== 'string' || typeof g.updatedAt !== 'string' || !Number.isFinite(Date.parse(g.updatedAt)) || typeof g.completed !== 'boolean' || !['partial','replaced','cipher'].includes(String(g.mode))) return null;
    for (const map of [g.cipher, g.guesses]) {
      if (!isRecord(map) || !Object.entries(map).every(([a,b]) => a.length === 1 && alphabet.includes(a) && typeof b === 'string' && b.length === 1 && alphabet.includes(b)) || new Set(Object.values(map)).size !== Object.keys(map).length) return null;
    }
    if (Object.keys(g.cipher as object).length !== alphabet.length) return null;
    const game = g as unknown as Game;
    if (transform(game.original, game.cipher) !== game.ciphertext || isSolved(game) !== game.completed) return null;
    return game;
  } catch { return null; }
}
export function loadGame(storage: StorageLike): { game: Game | null; error?: string } {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return { game: null };
    const game = parseGame(raw);
    return game ? { game } : { game: null, error: 'Сохранение повреждено или несовместимо. Можно начать новую игру.' };
  } catch { return { game: null, error: 'Хранилище браузера недоступно. Игра будет работать без сохранения.' }; }
}
export function saveGame(storage: StorageLike, game: Game): string | undefined {
  try { storage.setItem(STORAGE_KEY, JSON.stringify(game)); } catch { return 'Не удалось сохранить игру. Не закрывайте страницу, если хотите продолжить эту партию.'; }
}
