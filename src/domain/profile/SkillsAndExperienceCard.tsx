import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '../../shared/components/Card';
import { formatMonthYear } from '../../shared/lib/dates';
import { RecommendedSkills } from '../skill-assessment/RecommendedSkills';
import { SkillCheckDialog } from '../skill-assessment/SkillCheckDialog';
import { guidedSkillsPath } from '../skill-assessment/guidedSkillsPath';
import { useRecommendedSkills } from '../skill-assessment/useRecommendedSkills';
import { LevelMeter } from '../talent/LevelMeter';
import { useProfiles } from '../talent/ProfileStore';
import { SkillTag } from '../talent/SkillTag';
import { LEVEL_LABELS } from '../talent/skillLevels';
import type { Consultant, SkillLevel } from '../talent/types';
import { byEndDateNewestFirst, byLevelThenName } from './profileOrder';

interface SkillsAndExperienceCardProps {
  consultant: Consultant;
  isMe: boolean;
  listSearch?: string;
}

export function SkillsAndExperienceCard({ consultant, isMe, listSearch }: SkillsAndExperienceCardProps) {
  const skills = [...consultant.skills].sort(byLevelThenName);
  const pastProjects = [...consultant.pastProjects].sort(byEndDateNewestFirst);
  const growing = new Set(consultant.goals.skillsToGrow.map((s) => s.toLowerCase()));
  const recommendations = useRecommendedSkills(consultant);
  const { updateConsultant } = useProfiles();
  const [adding, setAdding] = useState<string | null>(null);
  const addSkill = (name: string, level: SkillLevel) => {
    updateConsultant(consultant.id, { about: consultant.about, goals: consultant.goals, skills: [...consultant.skills, { name, level }] });
    setAdding(null);
  };
  return (
    <Card title="Skills & experience" className="card-primary">
      <div className="sub-heading-row">
        <h3 className="sub-heading">Skills</h3>
        <span className="muted small">
          {skills.length} skills · levels 1–4
          {isMe && (
            <>
              {' · '}
              <Link to={guidedSkillsPath(consultant.id)} state={{ listSearch, from: 'profile' }}>
                Add skills with guidance
              </Link>
            </>
          )}
        </span>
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

      {isMe && (
        <RecommendedSkills
          consultantId={consultant.id}
          recommendations={recommendations}
          onAdd={setAdding}
          listSearch={listSearch}
          from="profile"
        />
      )}

      {adding && (
        <SkillCheckDialog
          consultant={consultant}
          skill={adding}
          onApply={(level) => addSkill(adding, level)}
          onClose={() => setAdding(null)}
        />
      )}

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
  );
}
