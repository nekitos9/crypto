import { matchCase } from './languages';
export type Substitution = Record<string, string>;
export type Random = () => number;

export function generateCipher(alphabet: string, random: Random = Math.random): Substitution {
  if (alphabet.length < 2 || new Set(alphabet).size !== alphabet.length) throw new Error('Алфавит должен содержать разные буквы.');
  const shuffled = [...alphabet];
  // Sattolo's cycle gives a bijection with no fixed points, without retry loops.
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * i);
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return Object.fromEntries([...alphabet].map((letter, index) => [letter, shuffled[index]]));
}
export function transform(text: string, mapping: Substitution): string {
  return [...text].map(letter => mapping[letter.toLowerCase()] ? matchCase(mapping[letter.toLowerCase()], letter) : letter).join('');
}
export function invert(mapping: Substitution): Substitution {
  return Object.fromEntries(Object.entries(mapping).map(([a,b]) => [b,a]));
}
export type ReplacementResult = { mapping: Substitution; error?: undefined } | { error: string; mapping?: undefined };
export function addReplacement(mapping: Substitution, from: string, to: string, alphabet: string): ReplacementResult {
  from = from.toLowerCase(); to = to.toLowerCase();
  if (from.length !== 1 || to.length !== 1 || !alphabet.includes(from) || !alphabet.includes(to)) return { error: 'Выберите две буквы выбранного языка.' };
  if (Object.entries(mapping).some(([key,value]) => key !== from && value === to)) return { error: `Буква «${to}» уже используется в другой подстановке. Сначала удалите её.` };
  return { mapping: { ...mapping, [from]: to } };
}
export function removeReplacement(mapping: Substitution, from: string): Substitution {
  const next = { ...mapping }; delete next[from]; return next;
}
