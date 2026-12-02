import { useState } from 'react';
import { languages } from '../game/languages';
import { updateGame, type Book, type Game, type DisplayMode } from '../game/model';
import { CipherText } from './CipherText';
import { ReplacementEditor } from './ReplacementEditor';
import { FrequencyPanel } from './FrequencyPanel';
export function GameScreen({ game, book, onChange, onHome }: { game: Game; book?: Book; onChange: (game: Game) => void; onHome: () => void }) {
  const [selected, setSelected] = useState('');
  const [showFrequencies, setShowFrequencies] = useState(false);
  const toggle = (mode: DisplayMode) => onChange(updateGame(game, { mode: game.mode === mode ? 'partial' : mode }));
  return <main className="game-screen"><div className="game-heading"><div><span className="eyebrow">{languages[game.language].name} / МОНОАЛФАВИТНЫЙ ШИФР</span><h1>{game.completed ? 'История раскрыта.' : 'Найдите смысл в шифре.'}</h1></div><button onClick={onHome}>{game.completed ? 'Новая игра' : 'К выбору игры'} <span aria-hidden="true">↗</span></button></div>
    {game.completed && <section className="victory card" role="status"><span className="eyebrow">ПОЛНОЕ РЕШЕНИЕ</span><h2>Текст успешно расшифрован!</h2>{book && <><p>{book.author} · <strong>«{book.title}»</strong></p><p>{languages[game.language].name} · <a href={book.source_url} target="_blank" rel="noreferrer">{book.source}</a></p></>}<button className="primary" onClick={onHome}>Начать новую игру</button></section>}
    <div className={`game-layout ${game.completed ? 'finished' : ''}`}><section className="card text-card"><div className="text-heading"><h2>{game.completed ? 'Расшифрованный текст' : 'Зашифрованный фрагмент'}</h2>{!game.completed && <button className="frequency-button" onClick={() => setShowFrequencies(true)}><span aria-hidden="true">▥</span> Показать частоты</button>}</div>
    {!game.completed && <><div className="display-options"><label><input type="checkbox" checked={game.mode === 'replaced'} onChange={() => toggle('replaced')}/>Показать только замененные</label><label><input type="checkbox" checked={game.mode === 'cipher'} onChange={() => toggle('cipher')}/>Показать закодированный текст</label></div><div className="text-legend"><span><i/>Буква шифра</span><span><i className="guess-dot"/>Ваша замена</span></div></>}
    {game.completed ? <div className="solved-text" lang={game.language}>{game.original}</div> : <CipherText game={game} selected={selected} onSelect={setSelected}/>}
    <div className="text-bottom">{game.completed ? 'Можно открыть следующую историю.' : 'Нажмите на любую букву, чтобы предложить замену.'}</div></section>
    {!game.completed && <ReplacementEditor game={game} selected={selected} onSelect={setSelected} onChange={guesses => onChange(updateGame(game, { guesses }))}/>}</div>
    {showFrequencies && <FrequencyPanel game={game} onClose={() => setShowFrequencies(false)} onSelect={setSelected}/>}
  </main>;
}
