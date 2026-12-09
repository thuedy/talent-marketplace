import { Link, useLocation } from 'react-router-dom';
import type { Consultant } from '../data/types';
import { AvailabilityChip, Avatar, SkillTag } from './ui';

/** Top 3 skills, with any skills the user filtered on shown first. */
function topSkills(c: Consultant, preferred: string[]) {
  return [...c.skills]
    .sort((a, b) => {
      const pa = preferred.includes(a.name) ? 1 : 0;
      const pb = preferred.includes(b.name) ? 1 : 0;
      return pb - pa || b.level - a.level;
    })
    .slice(0, 3);
}

export function PersonCard({ consultant, highlightSkills }: { consultant: Consultant; highlightSkills: string[] }) {
  const location = useLocation();
  return (
    <Link to={`/people/${consultant.id}`} state={{ listSearch: location.search }} className="person-card">
      <div className="person-card-head">
        <Avatar consultant={consultant} />
        <div className="person-card-title">
          <h3>{consultant.name}</h3>
          <p className="muted">
            {consultant.seniority} {consultant.role}
          </p>
        </div>
      </div>
      <p className="person-card-meta muted small">
        {consultant.practice} · {consultant.location}
      </p>
      <div className="skill-tags">
        {topSkills(consultant, highlightSkills).map((s) => (
          <SkillTag key={s.name} name={s.name} level={s.level} highlight={highlightSkills.includes(s.name)} />
        ))}
      </div>
      {consultant.goals.skillsToGrow.length > 0 && (
        <p className="person-card-goals" title={`Wants to grow: ${consultant.goals.skillsToGrow.join(', ')}`}>
          <span className="muted">Wants to grow:</span> {consultant.goals.skillsToGrow.join(', ')}
        </p>
      )}
      <div className="person-card-foot">
        <AvailabilityChip consultantId={consultant.id} showDetail />
      </div>
    </Link>
  );
}
