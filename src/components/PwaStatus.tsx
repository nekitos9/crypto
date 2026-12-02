import { useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
interface InstallEvent extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
export function PwaStatus() {
  const [install, setInstall] = useState<InstallEvent | null>(null);
  const [registrationError, setRegistrationError] = useState(false);
  const [hasController] = useState(() => 'serviceWorker' in navigator && !!navigator.serviceWorker.controller);
  const { offlineReady: [ready], needRefresh: [update], updateServiceWorker } = useRegisterSW({ onRegisterError: () => setRegistrationError(true) });
  const offlineReady = ready || hasController;
  useEffect(() => { const listener = (event: Event) => { event.preventDefault(); setInstall(event as InstallEvent); }; const installed = () => setInstall(null); window.addEventListener('beforeinstallprompt', listener); window.addEventListener('appinstalled', installed); return () => { window.removeEventListener('beforeinstallprompt', listener); window.removeEventListener('appinstalled', installed); }; }, []);
  return <div className="pwa-status"><span className={`status-dot ${offlineReady ? 'ready' : ''}`}/><span>{offlineReady ? 'Готово к игре офлайн' : registrationError ? 'Офлайн-копия пока недоступна' : 'Игра в своём ритме'}</span>{install && <button onClick={async () => { await install.prompt(); await install.userChoice; setInstall(null); }}>Установить</button>}{update && <button onClick={() => void updateServiceWorker(true)}>Обновить приложение</button>}</div>;
}
