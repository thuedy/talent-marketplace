interface HatchPatternsProps {
  prefix?: string;
}

/** SVG hatch patterns for tentative bookings and absences: `${prefix}tentative-hatch`, `${prefix}absence-hatch`. */
export function HatchPatterns({ prefix = '' }: HatchPatternsProps) {
  return (
    <defs>
      <pattern id={`${prefix}tentative-hatch`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
        <rect width="7" height="7" fill="var(--accent-soft)" />
        <line x1="0" y1="0" x2="0" y2="7" stroke="var(--accent-tint)" strokeWidth="5" />
      </pattern>
      <pattern id={`${prefix}absence-hatch`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
        <rect width="7" height="7" fill="var(--absence-bg)" />
        <line x1="0" y1="0" x2="0" y2="7" stroke="var(--absence-line)" strokeWidth="3" />
      </pattern>
    </defs>
  );
}
