export function frequencies(text: string, alphabet: string) {
  const counts = new Map<string, number>();
  for (const letter of text.toLowerCase()) if (alphabet.includes(letter)) counts.set(letter, (counts.get(letter) ?? 0) + 1);
  const total = [...counts.values()].reduce((a, b) => a + b, 0);
  return [...counts].map(([letter, count]) => ({ letter, count, percent: count / total * 100 })).sort((a,b) => b.count - a.count || alphabet.indexOf(a.letter) - alphabet.indexOf(b.letter));
}
