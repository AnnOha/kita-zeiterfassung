import { errorMessage } from '../lib/api.js';
import { IconMissing, IconOffline } from './icons.jsx';

// The address points to something that does not exist (a person or month of an unknown id).
// Trying again would not help, so there is no button.
export function NotFound({ text = 'Diese Seite gibt es nicht.' }) {
  return (
    <div className="empty" role="alert">
      <IconMissing />
      <p className="empty__title">Nicht gefunden</p>
      <p className="empty__text">{text}</p>
    </div>
  );
}

// A page could not be loaded. retry is useQuery's reload.
export default function LoadError({ error, retry }) {
  if (error.status === 404) return <NotFound text={error.message} />;
  return (
    <div className="callout callout--error" role="alert">
      <IconOffline />
      <div className="callout__body">
        <p className="callout__title">Konnte nicht geladen werden</p>
        <p className="callout__text">{errorMessage(error)}</p>
        <div className="callout__links">
          <button type="button" className="chip" onClick={retry}>Noch einmal versuchen</button>
        </div>
      </div>
    </div>
  );
}
