import { useState } from 'react';
import { formatMonthYear } from '../../shared/lib/dates';
import { useProfiles } from '../talent/ProfileStore';
import { SkillTag } from '../talent/SkillTag';
import type { Consultant } from '../talent/types';
import { byEndDateNewestFirst } from './profileOrder';
import { ProjectImportDialog } from './ProjectImportDialog';

interface PastProjectsSectionProps {
  consultant: Consultant;
  isMe: boolean;
}

export function PastProjectsSection({ consultant, isMe }: PastProjectsSectionProps) {
  const { updateConsultant } = useProfiles();
  const [importing, setImporting] = useState(false);
  const pastProjects = [...consultant.pastProjects].sort(byEndDateNewestFirst);

  return (
    <>
      <div className="sub-heading-row">
        <h3 className="sub-heading">Past projects</h3>
        {isMe && (
          <button type="button" className="btn btn-ghost btn-small" aria-haspopup="dialog" onClick={() => setImporting(true)}>
            <span aria-hidden="true">+</span> Add projects
          </button>
        )}
      </div>
      <ul className="past-projects">
        {pastProjects.map((p) => (
          <li key={p.name + p.start}>
            <div className="past-project-head">
              <strong>{p.name}</strong>
              <span className="muted small">
                {formatMonthYear(p.start)} – {formatMonthYear(p.end)}
              </span>
            </div>
            <p className="muted small">{[p.client, p.role].filter(Boolean).join(' · ')}</p>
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

      {importing && (
        <ProjectImportDialog
          existing={consultant.pastProjects}
          onAdd={(projects) => {
            updateConsultant(consultant.id, { pastProjects: [...consultant.pastProjects, ...projects] });
            setImporting(false);
          }}
          onClose={() => setImporting(false)}
        />
      )}
    </>
  );
}
