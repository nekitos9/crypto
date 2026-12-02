import { useState } from 'react';
import { languages, type Language } from '../game/languages';
import type { Game } from '../game/model';

interface Props { saved: Game | null; onStart: (language: Language) => void; onContinue: () => void }
export function StartScreen({ saved, onStart, onContinue }: Props) {
  const [language, setLanguage] = useState<Language>(saved?.language ?? 'ru');
  const [newSelected, setNewSelected] = useState(false);
  return <main className="start-screen">
    <section className="intro">
      <span className="eyebrow">ЛИТЕРАТУРА. ЛОГИКА. ВАША ИНТУИЦИЯ.</span>
      <h1>За каждой буквой —<br/><em>новая история.</em></h1>
      <p className="lead">Восстановите текст, скрытый за шифром. Ищите закономерности, сопоставляйте частоты и собирайте слова из своих гипотез.</p>
      <div className="cipher-preview" aria-hidden="true"><span>ф</span><span>ж</span><span className="revealed">с</span><span>ь</span><span className="revealed">л</span><span>я</span><span className="preview-arrow">→</span><span className="revealed">смысл</span></div>
      <div className="quiet-features"><span>Без спешки</span><span>Три языка</span><span>Можно офлайн</span></div>
    </section>
    <section className="setup card" aria-labelledby="setup-title">
      <span className="eyebrow">НОВАЯ ИГРА</span><h2 id="setup-title">Выберите язык текста</h2><p className="muted">У каждого языка свои закономерности.</p>
      {saved && !saved.completed && !newSelected && <div className="resume"><strong>Есть незаконченная игра</strong><p>{languages[saved.language].name} · {Object.keys(saved.guesses).length} замен</p><div className="button-row"><button className="primary" onClick={onContinue}>Продолжить</button><button onClick={() => setNewSelected(true)}>Начать новую</button></div></div>}
      <fieldset className="language-options"><legend className="sr-only">Язык текста</legend>{Object.entries(languages).map(([code, item]) => <label key={code} className={`language-option ${language === code ? 'chosen' : ''}`}><input type="radio" name="language" value={code} checked={language === code} onChange={() => setLanguage(code as Language)}/><span className="language-code">{code.toUpperCase()}</span><span><strong>{item.name}</strong><small>{item.caption}</small></span><span className="radio-mark"/></label>)}</fieldset>
      <button className="primary start-button" onClick={() => { if (!saved || saved.completed || window.confirm('Начать новую игру? Текущая незаконченная партия будет заменена.')) onStart(language); else setNewSelected(false); }}>Начать <span aria-hidden="true">↗</span></button>
      <p className="setup-note">Новый фрагмент и новый шифр в каждой партии.</p>
    </section>
    <section className="how-to" aria-labelledby="how-title"><h2 id="how-title">Маленькое расследование.<br/>Большое удовольствие.</h2><div><span className="step-number">01</span><h3>Замечайте</h3><p>Частые буквы, короткие слова и повторы помогут найти первые зацепки.</p></div><div><span className="step-number">02</span><h3>Предполагайте</h3><p>Выберите букву и предложите замену. Она появится во всём тексте.</p></div><div><span className="step-number">03</span><h3>Расшифровывайте</h3><p>Игра не оценивает отдельные догадки. Победа — когда весь текст восстановлен.</p></div></section>
  </main>;
}
