import { Card } from '../../shared/components/Card';
import { SkillTag } from '../talent/SkillTag';
import type { DevelopmentGoals } from '../talent/types';

interface GrowthCardProps {
  goals: DevelopmentGoals;
}

export function GrowthCard({ goals }: GrowthCardProps) {
  return (
    <Card title="Growth & preferences" className="growth-card">
      <div className="growth-columns">
        <div>
          <h3 className="sub-heading">Skills to grow</h3>
          {goals.skillsToGrow.length ? (
            <div className="skill-tags">
              {goals.skillsToGrow.map((s) => (
                <SkillTag key={s} name={s} />
              ))}
            </div>
          ) : (
            <p className="muted">None added yet.</p>
          )}
        </div>
        <div>
          <h3 className="sub-heading">Preferred next project</h3>
          <p>{goals.preferredNextProject || <span className="muted">None added yet.</span>}</p>
        </div>
        {goals.note && (
          <div>
            <h3 className="sub-heading">Notes for staffing</h3>
            <p>{goals.note}</p>
          </div>
        )}
      </div>
    </Card>
  );
}
