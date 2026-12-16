import { Link, useLocation, useParams } from 'react-router-dom';
import { Card } from '../../shared/components/Card';
import { EmptyState } from '../../shared/components/EmptyState';
import { HORIZON_END, TODAY, addDays, formatLong, formatRelative, isOlderThanSixMonths } from '../../shared/lib/dates';
import { AvailabilityHeadline } from '../availability/AvailabilityHeadline';
import { AvailabilityTimeline } from '../availability/AvailabilityTimeline';
import { useProfiles } from '../talent/ProfileStore';
import { Avatar } from '../talent/Avatar';
import { ME_ID } from '../talent/mock';
import { AboutIntro } from './AboutIntro';
import { GrowthCard } from './GrowthCard';
import { SkillsAndExperienceCard } from './SkillsAndExperienceCard';
import { useSavedNotice } from './useSavedNotice';

interface LocationState {
  listSearch?: string;
  saved?: boolean;
  savedMessage?: string;
}

export function ProfilePage() {
  const { id = '' } = useParams();
  const { getConsultant } = useProfiles();
  const location = useLocation();
  const state = (location.state ?? {}) as LocationState;
  const savedMessage = useSavedNotice(state);
  const consultant = getConsultant(id);
  const isMe = id === ME_ID;

  if (!consultant) {
    return (
      <div className="page">
        <EmptyState title="We couldn't find this person.">
          <Link to="/" className="btn">
            Back to people
          </Link>
        </EmptyState>
      </div>
    );
  }

  const editPath = `/people/${consultant.id}/edit`;
  const stale = isOlderThanSixMonths(consultant.lastUpdated);

  return (
    <div className="page profile-page">
      <Link to={{ pathname: '/', search: state.listSearch ?? '' }} className="back-link">
        ← Back to people
      </Link>

      {savedMessage && (
        <div className="toast" role="status">
          {savedMessage}
        </div>
      )}

      <header className="profile-header card">
        <Avatar consultant={consultant} size={72} />
        <div className="profile-id">
          <div className="profile-name-row">
            <h1>{consultant.name}</h1>
            {isMe && <span className="badge">This is you</span>}
          </div>
          <p className="profile-role">
            {consultant.seniority} {consultant.role}
          </p>
          <p className={`profile-updated${stale ? ' stale' : ''}`} title={`Last updated ${formatLong(consultant.lastUpdated)}`}>
            Updated {formatRelative(consultant.lastUpdated)}
            {stale && ' · may be out of date'}
          </p>

          {consultant.about ? (
            <AboutIntro key={consultant.id} text={consultant.about} />
          ) : (
            isMe && (
              <p className="profile-about-empty">
                <Link to={editPath} state={{ listSearch: state.listSearch }}>
                  Add an intro
                </Link>
              </p>
            )
          )}

          <dl className="facts">
            <div>
              <dt>Practice</dt>
              <dd>{consultant.practice}</dd>
            </div>
            <div>
              <dt>Location</dt>
              <dd>{consultant.location}</dd>
            </div>
            <div>
              <dt>Languages</dt>
              <dd>{consultant.languages.join(', ')}</dd>
            </div>
          </dl>
        </div>
        <div className="profile-actions">
          <AvailabilityHeadline consultantId={consultant.id} />
          {isMe && (
            <Link to={editPath} state={{ listSearch: state.listSearch }} className="btn btn-primary">
              Edit profile
            </Link>
          )}
        </div>
      </header>

      <Card
        title="Availability"
        className="card-primary"
        aside={
          <span className="muted small">
            Next 6 months: {formatLong(TODAY)} – {formatLong(addDays(HORIZON_END, -1))}
          </span>
        }
      >
        <AvailabilityTimeline consultantId={consultant.id} />
      </Card>

      <div className="profile-stack">
        <GrowthCard goals={consultant.goals} />
        <SkillsAndExperienceCard consultant={consultant} isMe={isMe} listSearch={state.listSearch} />
      </div>
    </div>
  );
}
