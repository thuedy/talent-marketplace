interface TagPickerProps {
  label: string;
  placeholder: string;
  options: string[];
  selected: string[];
  onChange: (next: string[]) => void;
}

/** A pick list that adds values as removable tags (used for skills and languages). */
export function TagPicker({
  label,
  placeholder,
  options,
  selected,
  onChange,
}: TagPickerProps) {
  return (
    <>
      <select aria-label={label} value="" onChange={(e) => e.target.value && onChange([...selected, e.target.value])}>
        <option value="">{placeholder}</option>
        {options
          .filter((o) => !selected.includes(o))
          .map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
      </select>
      {selected.length > 0 && (
        <div className="selected-tags">
          {selected.map((s) => (
            <span key={s} className="removable-tag">
              {s}
              <button aria-label={`Remove ${s}`} onClick={() => onChange(selected.filter((x) => x !== s))}>
                ×
              </button>
            </span>
          ))}
        </div>
      )}
    </>
  );
}
