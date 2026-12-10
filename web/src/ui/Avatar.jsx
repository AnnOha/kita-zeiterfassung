// "Anna Lindner" -> "AL". Decorative: the name always stands next to it.
const initials = (name) => name
  .split(/\s+/)
  .filter(Boolean)
  .map((part) => part[0])
  .filter((_, index, letters) => index === 0 || index === letters.length - 1)
  .join('')
  .toUpperCase();

export default function Avatar({ name, large = false }) {
  return (
    <span className={large ? 'avatar avatar--large' : 'avatar'} aria-hidden="true">
      {initials(name)}
    </span>
  );
}
