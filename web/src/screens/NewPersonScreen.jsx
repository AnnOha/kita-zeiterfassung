import NewPersonForm from './people/NewPersonForm.jsx';
import PersonFrame from './people/PersonFrame.jsx';

export default function NewPersonScreen() {
  return <PersonFrame title="Neue Person"><NewPersonForm /></PersonFrame>;
}
