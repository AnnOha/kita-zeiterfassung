// One label/value row inside a <div className="fields"> group. id connects label and input.
export default function FieldRow({ label, id, wide = false, children }) {
  return (
    <div className={wide ? 'fields__row fields__row--wide' : 'fields__row'}>
      <label className="fields__label" htmlFor={id}>{label}</label>
      <div className="fields__control">{children}</div>
    </div>
  );
}
