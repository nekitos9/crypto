import { useState } from 'react';
import corpus from './data/corpus.json';
import { createGame, type Book, type Game } from './game/model';
import { loadGame, saveGame } from './game/persistence';
import { StartScreen } from './components/StartScreen';
import { GameScreen } from './components/GameScreen';
import { PwaStatus } from './components/PwaStatus';
const books = corpus as Book[];
function readSaved() { try { return loadGame(window.localStorage); } catch { return { game: null, error: 'Хранилище браузера недоступно. Игра будет работать без сохранения.' }; } }
export default function App() {
  const [initial] = useState(readSaved);
  const [saved, setSaved] = useState<Game | null>(initial.game);
  const [game, setGame] = useState<Game | null>(null);
  const [error, setError] = useState(initial.error);
  function persist(next: Game) {
    setGame(next); setSaved(next);
    try { setError(saveGame(window.localStorage, next)); } catch { setError('Не удалось сохранить игру. Хранилище браузера недоступно.'); }
  }
  return <div className="app-shell"><header className="site-header"><a className="brand" href={import.meta.env.BASE_URL} onClick={event => { event.preventDefault(); setGame(null); }} aria-label="Crypto — главная"><span className="brand-mark" aria-hidden="true">C<span>·</span></span>Crypto<span className="brand-description">искусство расшифровки</span></a><PwaStatus/></header>
    {error && <div className="notice" role="alert">{error}</div>}
    {game ? <GameScreen key={game.ciphertext} game={game} book={books.find(book => book.id === game.bookId)} onChange={persist} onHome={() => { setGame(null); window.scrollTo(0, 0); }}/>
      : <StartScreen saved={saved} onContinue={() => setGame(saved)} onStart={language => { try { persist(createGame(language, books)); window.scrollTo(0, 0); } catch { setError('Не удалось создать игру. Попробуйте перезагрузить приложение.'); } }}/>}<footer className="site-footer"><span>Crypto <span aria-hidden="true">/</span> Одна буква может изменить всё.</span><span>Без таймера. Без подсказок ответа.</span></footer></div>;
}
