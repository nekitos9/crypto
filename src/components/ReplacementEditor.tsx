import { useRef, useState } from 'react';
import { addReplacement, removeReplacement, type Substitution } from '../game/cipher';
import { languages } from '../game/languages';
import type { Game } from '../game/model';
import { LetterField } from './LetterField';
interface Props { game: Game; selected: string; onSelect: (letter: string) => void; onChange: (mapping: Substitution) => void }
export function ReplacementEditor({ game, selected, onSelect, onChange }: Props) {
  const alphabet = languages[game.language].alphabet;
  const [target, setTarget] = useState('');
  const [message, setMessage] = useState('');
  const [showUnassigned, setShowUnassigned] = useState(false);
  const targetInput = useRef<HTMLInputElement>(null);
  const unassigned = [...alphabet].filter(letter => !game.guesses[letter] && game.ciphertext.toLowerCase().includes(letter));
  return <section className="card editor" aria-labelledby="editor-title"><span className="eyebrow">ВАШИ ГИПОТЕЗЫ</span><h2 id="editor-title">Буква за буквой</h2>
    <form onSubmit={event => { event.preventDefault(); const result = addReplacement(game.guesses, selected, target, alphabet); if (result.error) setMessage(result.error); else if (result.mapping) { onChange(result.mapping); setMessage('Замена добавлена.'); setTarget(''); } }}>
      <div className="pair-fields">
        <LetterField label="Буква в шифре" value={selected} alphabet={alphabet} language={game.language} onChange={value => { onSelect(value); setMessage(''); }}/>
        <span aria-hidden="true">→</span>
        <LetterField label="Заменить на" value={target} alphabet={alphabet} language={game.language} inputRef={targetInput} onChange={value => { setTarget(value); setMessage(''); }}/>
      </div>
      <button type="submit" className="primary full-width" disabled={!selected || !target}>Добавить</button>
    </form><p className="editor-message" role="status">{message || 'Введите букву, выберите из списка или нажмите на неё в тексте.'}</p>
    <button className="full-width unassigned-toggle" aria-expanded={showUnassigned} aria-controls="unassigned-letters" onClick={() => setShowUnassigned(!showUnassigned)}>Без замены · {unassigned.length}</button>
    {showUnassigned && <div id="unassigned-letters" className="unassigned-panel">
      <p>Буквы шифра в этом фрагменте, для которых ещё нет гипотезы:</p>
      <div className="unassigned-list" role="group" aria-label="Буквы без замены">{unassigned.map(letter => <button key={letter} aria-pressed={selected === letter} onClick={() => { onSelect(letter); setTarget(''); setMessage(''); targetInput.current?.focus(); }}>{letter}</button>)}</div>
      {!unassigned.length && <p>Все буквы получили замену. Это не проверка правильности.</p>}
    </div>}
    <div className="section-label"><h3>Список замен</h3><span>{Object.keys(game.guesses).length}</span></div>
    {Object.keys(game.guesses).length ? <div className="replacement-list" role="group" aria-label="Список замен">{Object.entries(game.guesses).map(([from,to]) => <button className={selected === from ? 'active-pair' : ''} key={from} onClick={() => { onSelect(from); setTarget(to); setMessage(''); }} aria-pressed={selected === from}>{from} <span>→</span> {to}</button>)}</div> : <p className="empty-state">Здесь появятся ваши замены.<br/>Начните с первой догадки.</p>}
    <button className="full-width" disabled={!game.guesses[selected]} onClick={() => { onChange(removeReplacement(game.guesses, selected)); setMessage('Замена удалена.'); }}>Удалить</button>
    <p className="editor-note">Красные буквы — без замены, зелёные — с вашей гипотезой. Цвет не указывает на правильность.</p>
  </section>;
}
