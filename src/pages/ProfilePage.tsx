import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { AvailabilityTimeline } from '../components/AvailabilityTimeline';
import { AvailabilityChip, Avatar, Card, EmptyState, LevelMeter, SkillTag } from '../components/ui';
import { ME_ID } from '../data/mock';
import { LEVEL_LABELS } from '../data/types';
import { HORIZON_END, TODAY, addDays, formatLong, formatMonthYear, formatRelative, isOlderThanSixMonths } from '../lib/dates';
import { useProfiles } from '../store/ProfileStore';

interface LocationState {
  listSearch?: string;
  saved?: boolean;
}

export function ProfilePage() {
  const { id = '' } = useParams();
  const { getConsultant } = useProfiles();
  const location = useLocation();
  const navigate = useNavigate();
  const state = (location.state ?? {}) as LocationState;
  const [showSaved, setShowSaved] = useState(Boolean(state.saved));
  const consultant = getConsultant(id);
  const isMe = id === ME_ID;

  useEffect(() => {
    if (!state.saved) return;
    // Clear the flag so a refresh doesn't show the message again.
    navigate(location.pathname, { replace: true, state: { listSearch: state.listSearch } });
    const t = setTimeout(() => setShowSaved(false), 4000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  const skills = [...consultant.skills].sort((a, b) => b.level - a.level || a.name.localeCompare(b.name));
  const pastProjects = [...consultant.pastProjects].sort((a, b) => b.end.localeCompare(a.end));

  return (
    <div className="page profile-page">
      <Link to={{ pathname: '/', search: state.listSearch ?? '' }} className="back-link">
        ← Back to people
      </Link>

      {showSaved && (
        <div className="toast" role="status">
          Your profile was updated.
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
          <p
            className={`profile-updated${isOlderThanSixMonths(consultant.lastUpdated) ? ' stale' : ''}`}
            title={`Last updated ${formatLong(consultant.lastUpdated)}`}
          >
            Updated {formatRelative(consultant.lastUpdated)}
            {isOlderThanSixMonths(consultant.lastUpdated) && ' · may be out of date'}
          </p>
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
          <AvailabilityChip consultantId={consultant.id} showDetail />
          {isMe && (
            <Link to={`/people/${consultant.id}/edit`} state={{ listSearch: state.listSearch }} className="btn btn-primary">
              Edit profile
            </Link>
          )}
        </div>
      </header>

      <Card
        title="Availability"
        aside={
          <span className="muted small">
            Next 6 months: {formatLong(TODAY)} – {formatLong(addDays(HORIZON_END, -1))}
          </span>
        }
      >
        <AvailabilityTimeline consultantId={consultant.id} />
      </Card>

      <div className="profile-grid">
        <Card title="Skills" aside={<span className="muted small">{skills.length} skills · levels 1–4</span>}>
          <ul className="skill-list">
            {skills.map((s) => (
              <li key={s.name}>
                <span className="skill-name">{s.name}</span>
                <LevelMeter level={s.level} focusable />
                <span className="skill-level muted">{LEVEL_LABELS[s.level]}</span>
              </li>
            ))}
          </ul>
        </Card>

        <div className="profile-side">
          <Card title="Development goals">
            <h3 className="sub-heading">Skills to grow</h3>
            {consultant.goals.skillsToGrow.length ? (
              <div className="skill-tags">
                {consultant.goals.skillsToGrow.map((s) => (
                  <SkillTag key={s} name={s} />
                ))}
              </div>
            ) : (
              <p className="muted">None added yet.</p>
            )}
            <h3 className="sub-heading">Preferred next project</h3>
            <p>{consultant.goals.preferredNextProject || <span className="muted">None added yet.</span>}</p>
            {consultant.goals.note && (
              <>
                <h3 className="sub-heading">Notes for staffing</h3>
                <p>{consultant.goals.note}</p>
              </>
            )}
          </Card>

          <Card title="Past projects">
            <ul className="past-projects">
              {pastProjects.map((p) => (
                <li key={p.name + p.start}>
                  <div className="past-project-head">
                    <strong>{p.name}</strong>
                    <span className="muted small">
                      {formatMonthYear(p.start)} – {formatMonthYear(p.end)}
                    </span>
                  </div>
                  <p className="muted small">
                    {p.client} · {p.role}
                  </p>
                  <p className="small">{p.summary}</p>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
