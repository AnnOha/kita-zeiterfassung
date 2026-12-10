import { useEffect, useRef } from 'react';
import { IconMissing } from './icons.jsx';

// Sits at the top of its form; on long forms it is scrolled into view when a message arrives.
export default function FormError({ message }) {
  const box = useRef(null);

  useEffect(() => {
    if (message) box.current.scrollIntoView({ block: 'nearest' });
  }, [message]);

  if (!message) return null;
  return (
    <p className="form-error" role="alert" ref={box}>
      <IconMissing />
      <span>{message}</span>
    </p>
  );
}
