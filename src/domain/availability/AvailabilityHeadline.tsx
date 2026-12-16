import { availabilityHeadline } from './availability';

interface AvailabilityHeadlineProps {
  consultantId: string;
}

export function AvailabilityHeadline({ consultantId }: AvailabilityHeadlineProps) {
  const h = availabilityHeadline(consultantId);
  return (
    <div className={`headline headline-${h.tone}`}>
      <p className="headline-main">
        <span className="chip-dot" aria-hidden="true" />
        {h.main}
      </p>
      {h.secondary && <p className="headline-secondary">{h.secondary}</p>}
    </div>
  );
}
