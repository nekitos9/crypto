import { useEffect, useRef } from 'react';
import { frequencies } from '../game/frequency';
import { languages } from '../game/languages';
import type { Game } from '../game/model';
export function FrequencyPanel({ game, onClose, onSelect }: { game: Game; onClose: () => void; onSelect: (letter: string) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const language = languages[game.language];
  const data = frequencies(game.ciphertext, language.alphabet);
  useEffect(() => { const node = dialog.current!; node.showModal(); return () => node.close(); }, []);
  return <dialog ref={dialog} className="frequency-dialog" onCancel={onClose} aria-labelledby="frequency-title"><div className="dialog-heading"><div><span className="eyebrow">ИНСТРУМЕНТЫ АНАЛИЗА</span><h2 id="frequency-title">Частоты букв</h2></div><button onClick={onClose} aria-label="Закрыть частоты">✕</button></div><p className="muted">Сколько раз каждая буква встречается в шифре. Нажмите на строку, чтобы выбрать букву.</p><div className="frequency-rows">{data.map(row => <button key={row.letter} className="frequency-row" onClick={() => { onSelect(row.letter); onClose(); }}><span className="frequency-letter">{row.letter} <small>{game.guesses[row.letter] ? `(${game.guesses[row.letter]})` : ''}</small></span><span className="bar-track"><span style={{ width: `${row.count / data[0].count * 100}%` }}/></span><span className="frequency-count">{row.count}</span><span className="frequency-percent">{row.percent.toFixed(1)}%</span></button>)}</div><div className="frequency-hint"><strong>Частые буквы · {language.name}</strong><p>{[...language.hint].join(' · ')}</p><small>Ориентир для языка, а не готовая замена. В конкретном тексте частоты могут отличаться.</small></div></dialog>;
}
