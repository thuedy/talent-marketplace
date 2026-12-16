import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '../../shared/components/Card';
import { ConfirmDialog } from '../../shared/components/ConfirmDialog';
import { formatMonthYear } from '../../shared/lib/dates';
import { RecommendedSkills } from '../skill-assessment/RecommendedSkills';
import { SkillCheckDialog } from '../skill-assessment/SkillCheckDialog';
import { guidedSkillsPath } from '../skill-assessment/guidedSkillsPath';
import { useRecommendedSkills } from '../skill-assessment/useRecommendedSkills';
import { SkillTag } from '../talent/SkillTag';
import type { Consultant } from '../talent/types';
import { ProfileSkillList } from './ProfileSkillList';
import { byEndDateNewestFirst, byLevelThenName } from './profileOrder';
import { useProfileSkills } from './useProfileSkills';

type SkillDialog = { kind: 'add' | 'reassess' | 'remove'; skill: string };

interface SkillsAndExperienceCardProps {
  consultant: Consultant;
  isMe: boolean;
  listSearch?: string;
}

export function SkillsAndExperienceCard({ consultant, isMe, listSearch }: SkillsAndExperienceCardProps) {
  const skills = [...consultant.skills].sort(byLevelThenName);
  const pastProjects = [...consultant.pastProjects].sort(byEndDateNewestFirst);
  const recommendations = useRecommendedSkills(consultant);
  const skillActions = useProfileSkills(consultant);
  const [dialog, setDialog] = useState<SkillDialog | null>(null);
  const close = () => setDialog(null);
  const levelOf = (name: string) => consultant.skills.find((s) => s.name === name)?.level;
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
      <ProfileSkillList
        skills={skills}
        skillsToGrow={consultant.goals.skillsToGrow}
        onReassess={isMe ? (name) => setDialog({ kind: 'reassess', skill: name }) : undefined}
        onRemove={isMe ? (name) => setDialog({ kind: 'remove', skill: name }) : undefined}
      />

      {isMe && (
        <RecommendedSkills
          consultantId={consultant.id}
          recommendations={recommendations}
          onAdd={(name) => setDialog({ kind: 'add', skill: name })}
          listSearch={listSearch}
          from="profile"
        />
      )}

      {dialog?.kind === 'add' && (
        <SkillCheckDialog
          consultant={consultant}
          skill={dialog.skill}
          onApply={(level) => {
            skillActions.add(dialog.skill, level);
            close();
          }}
          onClose={close}
        />
      )}

      {dialog?.kind === 'reassess' && (
        <SkillCheckDialog
          consultant={consultant}
          skill={dialog.skill}
          currentLevel={levelOf(dialog.skill)}
          onApply={(level) => {
            skillActions.setLevel(dialog.skill, level);
            close();
          }}
          onClose={close}
        />
      )}

      {dialog?.kind === 'remove' && (
        <ConfirmDialog
          title={`Remove ${dialog.skill}?`}
          confirmLabel="Remove"
          onConfirm={() => {
            skillActions.remove(dialog.skill);
            close();
          }}
          onClose={close}
        >
          It disappears from your profile and from staffing searches. You can add it again any time.
        </ConfirmDialog>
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
