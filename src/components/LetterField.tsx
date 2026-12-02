import { useId, type Ref } from 'react';
import { normalize, type Language } from '../game/languages';

interface Props {
  label: string;
  value: string;
  alphabet: string;
  language: Language;
  onChange: (value: string) => void;
  inputRef?: Ref<HTMLInputElement>;
}

export function LetterField({ label, value, alphabet, language, onChange, inputRef }: Props) {
  const id = useId();
  return <div className="letter-field">
    <label htmlFor={id}>{label}</label>
    <div className="letter-input-row">
      <input id={id} ref={inputRef} value={value} maxLength={1} placeholder="—"
        autoComplete="off" autoCapitalize="none" spellCheck={false}
        onFocus={event => event.currentTarget.select()}
        onChange={event => onChange(normalize(event.target.value, language).toLowerCase())}/>
      <select aria-label={`Список: ${label}`} title={`Выбрать из списка: ${label}`} value={alphabet.includes(value) ? value : ''} onChange={event => onChange(event.target.value)}>
        <option value="">—</option>
        {[...alphabet].map(letter => <option key={letter} value={letter}>{letter}</option>)}
      </select>
      <span className="letter-dropdown-mark" aria-hidden="true">▾</span>
    </div>
  </div>;
}
