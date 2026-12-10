import { useId, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Card, EmptyState } from '../components/ui';
import { SKILL_CATALOG } from '../data/mock';
import { LEVEL_DESCRIPTIONS, LEVEL_LABELS, levelTooltip, type Skill, type SkillLevel } from '../data/types';
import { useProfiles } from '../store/ProfileStore';

const LEVELS: SkillLevel[] = [1, 2, 3, 4];

function LevelPicker({ value, onChange, label }: { value: SkillLevel; onChange: (l: SkillLevel) => void; label: string }) {
  return (
    <div className="level-picker" role="radiogroup" aria-label={label}>
      {LEVELS.map((l) => (
        <button
          type="button"
          key={l}
          role="radio"
          aria-checked={value === l}
          className={value === l ? 'on' : value > l ? 'below' : ''}
          title={levelTooltip(l)}
          onClick={() => onChange(l)}
        >
          <span className="level-num">{l}</span>
          <span className="level-word">{LEVEL_LABELS[l]}</span>
        </button>
      ))}
    </div>
  );
}

function normalise(name: string): string {
  const trimmed = name.trim().replace(/\s+/g, ' ');
  // Use the catalogue spelling if it matches, otherwise keep what was typed.
  return SKILL_CATALOG.find((s) => s.toLowerCase() === trimmed.toLowerCase()) ?? trimmed;
}

export function EditProfilePage() {
  const { id = '' } = useParams();
  const { getConsultant, updateConsultant } = useProfiles();
  const navigate = useNavigate();
  const location = useLocation();
  const listSearch = (location.state as { listSearch?: string } | null)?.listSearch;
  const consultant = getConsultant(id);
  const formId = useId();

  const [about, setAbout] = useState(() => consultant?.about ?? '');
  const [skills, setSkills] = useState<Skill[]>(() => consultant?.skills ?? []);
  const [newSkill, setNewSkill] = useState('');
  const [newLevel, setNewLevel] = useState<SkillLevel>(2);
  const [skillError, setSkillError] = useState('');

  const [growSkills, setGrowSkills] = useState<string[]>(() => consultant?.goals.skillsToGrow ?? []);
  const [newGrow, setNewGrow] = useState('');
  const [preferred, setPreferred] = useState(() => consultant?.goals.preferredNextProject ?? '');
  const [note, setNote] = useState(() => consultant?.goals.note ?? '');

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

  const profilePath = `/people/${consultant.id}`;

  const addSkill = () => {
    const name = normalise(newSkill);
    if (!name) return setSkillError('Type or pick a skill name.');
    if (skills.some((s) => s.name.toLowerCase() === name.toLowerCase()))
      return setSkillError(`${name} is already in your skills. Change its level above instead.`);
    setSkills([...skills, { name, level: newLevel }]);
    setNewSkill('');
    setNewLevel(2);
    setSkillError('');
  };

  const addGrowSkill = () => {
    const name = normalise(newGrow);
    if (!name || growSkills.some((s) => s.toLowerCase() === name.toLowerCase())) return setNewGrow('');
    setGrowSkills([...growSkills, name]);
    setNewGrow('');
  };

  const save = (e: FormEvent) => {
    e.preventDefault();
    updateConsultant(consultant.id, {
      about: about.trim() || undefined,
      skills,
      goals: {
        skillsToGrow: growSkills,
        preferredNextProject: preferred.trim(),
        note: note.trim() || undefined,
      },
    });
    navigate(profilePath, { state: { saved: true, listSearch } });
  };

  const onEnter = (fn: () => void) => (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      fn();
    }
  };

  return (
    <form className="page edit-page" onSubmit={save}>
      <Link to={profilePath} state={{ listSearch }} className="back-link">
        ← Back to profile
      </Link>
      <div className="page-head">
        <div>
          <h1>Edit profile</h1>
          <p className="muted">{consultant.name}: update your profile, skills and what you want to work on next.</p>
        </div>
      </div>

      <Card title="About me">
        <label className="field-label" htmlFor={`${formId}-about`}>
          Your background, experience and preferences, in your own words
        </label>
        <textarea
          id={`${formId}-about`}
          rows={5}
          value={about}
          onChange={(e) => setAbout(e.target.value)}
          placeholder="e.g. 8 years in service design, mostly in healthcare and the public sector. I enjoy research-heavy projects and coaching juniors. Happy to travel within the Nordics."
        />
        <p className="hint">Shown at the top of your profile. Leave an empty line between paragraphs.</p>
      </Card>

      <Card title="Skills" aside={<span className="muted small">{skills.length} skills</span>}>
        <ul className="level-guide">
          {LEVELS.map((l) => (
            <li key={l}>
              <strong>
                {l} {LEVEL_LABELS[l]}
              </strong>
              <span className="muted">{LEVEL_DESCRIPTIONS[l]}</span>
            </li>
          ))}
        </ul>

        <ul className="skill-editor">
          {skills.map((s, i) => (
            <li key={s.name}>
              <span className="skill-name">{s.name}</span>
              <LevelPicker
                label={`Level for ${s.name}`}
                value={s.level}
                onChange={(level) => setSkills(skills.map((x, j) => (j === i ? { ...x, level } : x)))}
              />
              <button
                type="button"
                className="btn btn-ghost btn-small"
                onClick={() => setSkills(skills.filter((_, j) => j !== i))}
                aria-label={`Remove ${s.name}`}
              >
                Remove
              </button>
            </li>
          ))}
          {skills.length === 0 && <li className="muted">No skills yet. Add one below.</li>}
        </ul>

        <div className="add-skill">
          <label className="field-label" htmlFor={`${formId}-new-skill`}>
            Add a skill
          </label>
          <div className="add-skill-row">
            <input
              id={`${formId}-new-skill`}
              list={`${formId}-catalog`}
              placeholder="e.g. Accessibility"
              value={newSkill}
              onChange={(e) => {
                setNewSkill(e.target.value);
                setSkillError('');
              }}
              onKeyDown={onEnter(addSkill)}
            />
            <LevelPicker label="Level for new skill" value={newLevel} onChange={setNewLevel} />
            <button type="button" className="btn" onClick={addSkill}>
              Add skill
            </button>
          </div>
          {skillError && (
            <p className="field-error" role="alert">
              {skillError}
            </p>
          )}
          <datalist id={`${formId}-catalog`}>
            {SKILL_CATALOG.filter((name) => !skills.some((s) => s.name === name)).map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </div>
      </Card>

      <Card title="Development goals">
        <label className="field-label" htmlFor={`${formId}-grow`}>
          Skills to grow
        </label>
        <div className="selected-tags">
          {growSkills.map((s) => (
            <span key={s} className="removable-tag">
              {s}
              <button type="button" aria-label={`Remove ${s}`} onClick={() => setGrowSkills(growSkills.filter((x) => x !== s))}>
                ×
              </button>
            </span>
          ))}
        </div>
        <div className="add-skill-row narrow">
          <input
            id={`${formId}-grow`}
            list={`${formId}-grow-catalog`}
            placeholder="e.g. Business design"
            value={newGrow}
            onChange={(e) => setNewGrow(e.target.value)}
            onKeyDown={onEnter(addGrowSkill)}
          />
          <button type="button" className="btn" onClick={addGrowSkill}>
            Add
          </button>
          <datalist id={`${formId}-grow-catalog`}>
            {SKILL_CATALOG.filter((n) => !growSkills.includes(n)).map((n) => (
              <option key={n} value={n} />
            ))}
          </datalist>
        </div>

        <label className="field-label" htmlFor={`${formId}-preferred`}>
          Preferred next project
        </label>
        <textarea
          id={`${formId}-preferred`}
          rows={2}
          value={preferred}
          onChange={(e) => setPreferred(e.target.value)}
          placeholder="What kind of project, client or role would you like next?"
        />

        <label className="field-label" htmlFor={`${formId}-note`}>
          Notes for staffing <span className="muted">(optional)</span>
        </label>
        <textarea
          id={`${formId}-note`}
          rows={2}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Anything else staffing should know, e.g. travel or part-time wishes."
        />
      </Card>

      <div className="form-footer">
        <p className="muted small">Changes are kept for this browser session only.</p>
        <div className="form-actions">
          <Link to={profilePath} state={{ listSearch }} className="btn btn-ghost">
            Cancel
          </Link>
          <button type="submit" className="btn btn-primary">
            Save changes
          </button>
        </div>
      </div>
    </form>
  );
}
