import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '../../shared/components/Card';
import { ConfirmDialog } from '../../shared/components/ConfirmDialog';
import { RecommendedSkills } from '../skill-assessment/RecommendedSkills';
import { SkillCheckDialog } from '../skill-assessment/SkillCheckDialog';
import { guidedSkillsPath } from '../skill-assessment/guidedSkillsPath';
import { useRecommendedSkills } from '../skill-assessment/useRecommendedSkills';
import type { Consultant } from '../talent/types';
import { PastProjectsSection } from './PastProjectsSection';
import { ProfileSkillList } from './ProfileSkillList';
import { byLevelThenName } from './profileOrder';
import { useProfileSkills } from './useProfileSkills';

type SkillDialog = { kind: 'add' | 'reassess' | 'remove'; skill: string };

interface SkillsAndExperienceCardProps {
  consultant: Consultant;
  isMe: boolean;
  listSearch?: string;
}

export function SkillsAndExperienceCard({ consultant, isMe, listSearch }: SkillsAndExperienceCardProps) {
  const skills = [...consultant.skills].sort(byLevelThenName);
  const { recommendations, byAi } = useRecommendedSkills(consultant);
  const skillActions = useProfileSkills(consultant);
  const [dialog, setDialog] = useState<SkillDialog | null>(null);
  const close = () => setDialog(null);
  const levelOf = (name: string) => consultant.skills.find((s) => s.name === name)?.level;
  return (
    <Card
      title="Skills & experience"
      className="card-primary"
      aside={
        isMe && (
          <Link to={guidedSkillsPath(consultant.id)} state={{ listSearch, from: 'profile' }} className="btn btn-small">
            <span aria-hidden="true">+</span> Add skills
          </Link>
        )
      }
    >
      <div className="sub-heading-row">
        <h3 className="sub-heading">Skills</h3>
        <span className="muted small">{skills.length} skills · levels 1–4</span>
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
          byAi={byAi}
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

      <PastProjectsSection consultant={consultant} isMe={isMe} />
    </Card>
  );
}
