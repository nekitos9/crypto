import { displayLetter, type Game } from '../game/model';
export function CipherText({ game, selected, onSelect }: { game: Game; selected: string; onSelect: (letter: string) => void }) {
  return <div className="cipher-text" aria-label="Текст для расшифровки" lang={game.language}>{game.ciphertext.split(/(\s+)/).map((word, wi) => /^\s+$/.test(word) ? word : <span className="word" key={wi}>{[...word].map((letter, i) => {
    const shown = displayLetter(letter, game);
    return shown.cipherLetter ? <button key={i} type="button" className={`letter ${shown.replaced ? 'replaced' : ''} ${selected === shown.cipherLetter ? 'selected' : ''}`} aria-label={`Буква в шифре ${shown.cipherLetter}${shown.replaced ? `, замена ${shown.text}` : ''}`} aria-pressed={selected === shown.cipherLetter} onClick={() => onSelect(shown.cipherLetter!)}>{shown.text}</button> : <span key={i}>{letter}</span>;
  })}</span>)}</div>;
}
