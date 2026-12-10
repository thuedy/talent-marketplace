import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { AvailabilityTimeline } from '../components/AvailabilityTimeline';
import { Avatar, Card, EmptyState, LevelMeter, SkillTag } from '../components/ui';
import { ME_ID } from '../data/mock';
import { LEVEL_LABELS } from '../data/types';
import { availabilityHeadline } from '../lib/availability';
import { HORIZON_END, TODAY, addDays, formatLong, formatMonthYear, formatRelative, isOlderThanSixMonths } from '../lib/dates';
import { useProfiles } from '../store/ProfileStore';

interface LocationState {
  listSearch?: string;
  saved?: boolean;
}

/** The "About me" text, cut to 3 lines with a Read more toggle when it's longer. */
function AboutIntro({ text }: { text: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);
  const id = useId();

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => {
      if (!expanded) setOverflows(el.scrollHeight > el.clientHeight + 1);
    };
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [text, expanded]);

  return (
    <div className="profile-about">
      <div ref={ref} id={id} className={`profile-about-text${expanded ? ' expanded' : ''}`}>
        {text.split(/\n\s*\n/).map((para, i) => (
          <p key={i}>{para}</p>
        ))}
      </div>
      {(overflows || expanded) && (
        <button className="link-button small" aria-expanded={expanded} aria-controls={id} onClick={() => setExpanded(!expanded)}>
          {expanded ? 'Show less' : 'Read more'}
        </button>
      )}
    </div>
  );
}

function AvailabilitySummary({ consultantId }: { consultantId: string }) {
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
  const growing = new Set(consultant.goals.skillsToGrow.map((s) => s.toLowerCase()));
  const editPath = `/people/${consultant.id}/edit`;
  const stale = isOlderThanSixMonths(consultant.lastUpdated);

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
          <AvailabilitySummary consultantId={consultant.id} />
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

      <div className="profile-grid">
        <Card title="Skills & experience" className="card-primary">
          <div className="sub-heading-row">
            <h3 className="sub-heading">Skills</h3>
            <span className="muted small">{skills.length} skills · levels 1–4</span>
          </div>
          <ul className="skill-list">
            {skills.map((s) => (
              <li key={s.name}>
                <span className="skill-name">
                  {s.name}
                  {growing.has(s.name.toLowerCase()) && (
                    <span className="growing-tag" title="Also listed under skills to grow">
                      Growing
                    </span>
                  )}
                </span>
                <LevelMeter level={s.level} focusable />
                <span className="skill-level muted">{LEVEL_LABELS[s.level]}</span>
              </li>
            ))}
          </ul>

          <h3 className="sub-heading">Past projects</h3>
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
                {p.skills && p.skills.length > 0 && (
                  <div className="skill-tags project-skills" aria-label="Skills used">
                    {p.skills.map((name) => (
                      <SkillTag key={name} name={name} />
                    ))}
                  </div>
                )}
              </li>
            ))}
            {pastProjects.length === 0 && <li className="muted">No past projects added yet.</li>}
          </ul>
        </Card>

        <Card title="Growth & preferences">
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
      </div>
    </div>
  );
}
