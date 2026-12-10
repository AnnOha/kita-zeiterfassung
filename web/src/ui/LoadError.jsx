import { errorMessage } from '../lib/api.js';
import { IconOffline } from './icons.jsx';

// A page could not be loaded. retry is useQuery's reload.
export default function LoadError({ error, retry }) {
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
