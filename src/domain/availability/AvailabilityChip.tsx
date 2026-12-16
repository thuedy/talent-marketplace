import { availabilitySummary } from './availability';

interface AvailabilityChipProps {
  consultantId: string;
  showDetail?: boolean;
}

export function AvailabilityChip({ consultantId, showDetail = false }: AvailabilityChipProps) {
  const summary = availabilitySummary(consultantId);
  return (
    <span className="availability">
      <span className={`chip chip-${summary.tone}`}>
        <span className="chip-dot" aria-hidden="true" />
        <span>
          <span className="chip-label">{summary.label}</span>
          {summary.tentative && (
            <>
              {' '}
              <span className="chip-tentative">({summary.tentative})</span>
            </>
          )}
        </span>
      </span>
      {showDetail && summary.detail && <span className="availability-detail">{summary.detail}</span>}
    </span>
  );
}
