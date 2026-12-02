export const languages = {
  ru: { name: 'Русский', alphabet: 'абвгдежзийклмнопрстуфхцчшщъыьэюя', hint: 'оеаинтсрвл', caption: 'От Пушкина до Чехова' },
  en: { name: 'English', alphabet: 'abcdefghijklmnopqrstuvwxyz', hint: 'etaoinshr', caption: 'От Остин до Конан Дойла' },
  de: { name: 'Deutsch', alphabet: 'abcdefghijklmnopqrstuvwxyzäöüß', hint: 'enisratdhu', caption: 'От Гофмана до Кафки' },
} as const;
export type Language = keyof typeof languages;
export function normalize(text: string, lang: Language): string {
  const clean = text.normalize('NFC');
  return lang === 'ru' ? clean.replace(/ё/g, 'е').replace(/Ё/g, 'Е') : lang === 'de' ? clean.replace(/ẞ/g, 'ß').replace(/ſ/g, 's') : clean;
}
// Unlike String.toUpperCase(), this never expands ß into two cipher letters.
export const matchCase = (letter: string, original: string) => original === original.toLowerCase() ? letter : letter === 'ß' ? 'ẞ' : letter.toUpperCase();
