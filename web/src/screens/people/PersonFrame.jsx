import { Link } from '../../app/router.jsx';
import { IconChevronLeft } from '../../ui/icons.jsx';

// Page of one person, new or existing, with the way back to the list.
export default function PersonFrame({ title, children }) {
  return (
    <div className="page page--narrow">
      <header className="page-header">
        <Link to="people" className="backlink">
          <IconChevronLeft />
          <span>Personen</span>
        </Link>
        <div className="page-header__row"><h1 className="title">{title}</h1></div>
      </header>
      {children}
    </div>
  );
}
