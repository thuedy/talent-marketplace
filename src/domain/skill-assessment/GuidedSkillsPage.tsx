import { useId, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Card } from '../../shared/components/Card';
import { EmptyState } from '../../shared/components/EmptyState';
import { LevelMeter } from '../talent/LevelMeter';
import { LevelPicker } from '../talent/LevelPicker';
import { useProfiles } from '../talent/ProfileStore';
import { SKILL_CATALOG } from '../talent/mock';
import { LEVEL_DESCRIPTIONS, LEVEL_LABELS } from '../talent/skillLevels';
import type { Consultant, SkillLevel } from '../talent/types';
import './guidedSkills.css';
import { QUESTIONS, assess, type Answers, type QuestionKey } from './skillAssessment';
import { projectsWithSkill, suggestSkills } from './skillSuggestions';

type Step = 'choose' | 'assess' | 'review';

interface NavState {
  listSearch?: string;
  from?: 'edit' | 'profile';
}

const STEPS: { id: Step; label: string }[] = [
  { id: 'choose', label: 'Choose skills' },
  { id: 'assess', label: 'Your experience' },
  { id: 'review', label: 'Review' },
];

function normalise(name: string): string {
  const trimmed = name.trim().replace(/\s+/g, ' ');
  return SKILL_CATALOG.find((s) => s.toLowerCase() === trimmed.toLowerCase()) ?? trimmed;
}

export function GuidedSkillsPage() {
  const { id = '' } = useParams();
  const { consultants, getConsultant, updateConsultant } = useProfiles();
  const navigate = useNavigate();
  const nav = (useLocation().state ?? {}) as NavState;
  const consultant = getConsultant(id);

  const [step, setStep] = useState<Step>('choose');
  const [selected, setSelected] = useState<string[]>([]);
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<string, Answers>>({});
  const [overrides, setOverrides] = useState<Record<string, SkillLevel>>({});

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

  const backPath = nav.from === 'edit' ? `/people/${consultant.id}/edit` : `/people/${consultant.id}`;
  const backLabel = nav.from === 'edit' ? '← Back to edit profile' : '← Back to profile';

  const finalLevel = (skill: string): SkillLevel | undefined => overrides[skill] ?? assess(answers[skill] ?? {}).level;
  const isDone = (skill: string) => overrides[skill] !== undefined || assess(answers[skill] ?? {}).complete;

  const toggle = (name: string) =>
    setSelected((prev) => (prev.includes(name) ? prev.filter((s) => s !== name) : [...prev, name]));

  const remove = (name: string) => {
    const next = selected.filter((s) => s !== name);
    setSelected(next);
    if (next.length === 0) setStep('choose');
    setCurrent((c) => Math.min(c, Math.max(next.length - 1, 0)));
  };

  const save = () => {
    const added = selected
      .map((name) => ({ name, level: finalLevel(name) }))
      .filter((s): s is { name: string; level: SkillLevel } => s.level !== undefined);
    updateConsultant(consultant.id, {
      about: consultant.about,
      goals: consultant.goals,
      skills: [...consultant.skills, ...added],
    });
    navigate(`/people/${consultant.id}`, {
      state: {
        saved: true,
        savedMessage: `${added.length} ${added.length === 1 ? 'skill' : 'skills'} added to your profile.`,
        listSearch: nav.listSearch,
      },
    });
  };

  const stepIndex = STEPS.findIndex((s) => s.id === step);

  return (
    <div className="page guided-page">
      <Link to={backPath} state={{ listSearch: nav.listSearch }} className="back-link">
        {backLabel}
      </Link>
      <div className="page-head">
        <div>
          <h1>Add skills, step by step</h1>
          <p className="muted">
            Pick skills, answer a few questions about your experience, and we suggest a level. No quiz, and you
            always have the last word.
          </p>
        </div>
      </div>

      <ol className="stepper" aria-label="Progress">
        {STEPS.map((s, i) => (
          <li key={s.id} className={i === stepIndex ? 'current' : i < stepIndex ? 'done' : ''} aria-current={i === stepIndex ? 'step' : undefined}>
            <span className="stepper-num">{i < stepIndex ? '✓' : i + 1}</span>
            {s.label}
          </li>
        ))}
      </ol>

      {step === 'choose' && (
        <ChooseStep
          consultant={consultant}
          everyone={consultants}
          selected={selected}
          onToggle={toggle}
          onAdd={(name) => !selected.includes(name) && setSelected([...selected, name])}
          onNext={() => {
            setCurrent(0);
            setStep('assess');
          }}
          cancelPath={backPath}
          listSearch={nav.listSearch}
        />
      )}

      {step === 'assess' && selected[current] && (
        <AssessStep
          key={selected[current]}
          consultant={consultant}
          skill={selected[current]}
          index={current}
          total={selected.length}
          answers={answers[selected[current]] ?? {}}
          override={overrides[selected[current]]}
          onAnswer={(key, value) =>
            setAnswers((prev) => ({ ...prev, [selected[current]]: { ...prev[selected[current]], [key]: value } }))
          }
          onOverride={(level) => setOverrides((prev) => ({ ...prev, [selected[current]]: level }))}
          onClearOverride={() =>
            setOverrides((prev) => {
              const next = { ...prev };
              delete next[selected[current]];
              return next;
            })
          }
          canContinue={isDone(selected[current])}
          onBack={() => (current === 0 ? setStep('choose') : setCurrent(current - 1))}
          onSkip={() => remove(selected[current])}
          onNext={() => (current === selected.length - 1 ? setStep('review') : setCurrent(current + 1))}
        />
      )}

      {step === 'review' && (
        <ReviewStep
          skills={selected}
          levelOf={finalLevel}
          isOverride={(s) => overrides[s] !== undefined}
          reasonsOf={(s) => assess(answers[s] ?? {}).reasons}
          onEdit={(i) => {
            setCurrent(i);
            setStep('assess');
          }}
          onRemove={remove}
          onBack={() => {
            setCurrent(selected.length - 1);
            setStep('assess');
          }}
          onSave={save}
        />
      )}
    </div>
  );
}

/* ---------- Step 1: choose ---------- */

function ChooseStep({
  consultant,
  everyone,
  selected,
  onToggle,
  onAdd,
  onNext,
  cancelPath,
  listSearch,
}: {
  consultant: Consultant;
  everyone: Consultant[];
  selected: string[];
  onToggle: (name: string) => void;
  onAdd: (name: string) => void;
  onNext: () => void;
  cancelPath: string;
  listSearch?: string;
}) {
  const formId = useId();
  const groups = useMemo(() => suggestSkills(consultant, everyone), [consultant, everyone]);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const owned = new Set(consultant.skills.map((s) => s.name.toLowerCase()));
  const suggested = new Set(groups.flatMap((g) => g.skills.map((s) => s.name)));
  const custom = selected.filter((s) => !suggested.has(s));

  const addTyped = () => {
    const name = normalise(query);
    if (!name) return setError('Type or pick a skill name.');
    if (owned.has(name.toLowerCase())) return setError(`${name} is already on your profile. Change its level on Edit profile.`);
    onAdd(name);
    setQuery('');
    setError('');
  };

  return (
    <>
      {groups.map((g) => (
        <Card key={g.id} title={g.title} className="suggestion-group">
          <p className="muted small suggestion-desc">{g.description}</p>
          <ul className="suggestion-grid">
            {g.skills.map((s) => {
              const on = selected.includes(s.name);
              return (
                <li key={s.name}>
                  <button type="button" className={`suggestion${on ? ' on' : ''}`} aria-pressed={on} onClick={() => onToggle(s.name)}>
                    <span className="suggestion-check" aria-hidden="true">
                      {on ? '✓' : '+'}
                    </span>
                    <span>
                      <strong>{s.name}</strong>
                      <span className="muted small">{s.reason}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>
      ))}

      <Card title="Something else?">
        <label className="field-label" htmlFor={`${formId}-search`}>
          Search all skills, or type your own
        </label>
        <div className="add-skill-row narrow">
          <input
            id={`${formId}-search`}
            list={`${formId}-catalog`}
            placeholder="e.g. Accessibility"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setError('');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addTyped();
              }
            }}
          />
          <button type="button" className="btn" onClick={addTyped}>
            Add
          </button>
          <datalist id={`${formId}-catalog`}>
            {SKILL_CATALOG.filter((n) => !owned.has(n.toLowerCase()) && !selected.includes(n)).map((n) => (
              <option key={n} value={n} />
            ))}
          </datalist>
        </div>
        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
        {custom.length > 0 && (
          <div className="selected-tags">
            {custom.map((s) => (
              <span key={s} className="removable-tag">
                {s}
                <button type="button" aria-label={`Remove ${s}`} onClick={() => onToggle(s)}>
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </Card>

      <div className="form-footer">
        <p className="muted small" aria-live="polite">
          {selected.length === 0 ? 'Pick one or more skills to continue.' : `${selected.length} selected: ${selected.join(', ')}`}
        </p>
        <div className="form-actions">
          <Link to={cancelPath} state={{ listSearch }} className="btn btn-ghost">
            Cancel
          </Link>
          <button type="button" className="btn btn-primary" disabled={selected.length === 0} onClick={onNext}>
            Continue
          </button>
        </div>
      </div>
    </>
  );
}

/* ---------- Step 2: assess one skill ---------- */

function AssessStep({
  consultant,
  skill,
  index,
  total,
  answers,
  override,
  onAnswer,
  onOverride,
  onClearOverride,
  canContinue,
  onBack,
  onSkip,
  onNext,
}: {
  consultant: Consultant;
  skill: string;
  index: number;
  total: number;
  answers: Answers;
  override?: SkillLevel;
  onAnswer: (key: QuestionKey, value: number) => void;
  onOverride: (l: SkillLevel) => void;
  onClearOverride: () => void;
  canContinue: boolean;
  onBack: () => void;
  onSkip: () => void;
  onNext: () => void;
}) {
  const formId = useId();
  const result = assess(answers);
  const evidence = projectsWithSkill(consultant, skill);
  const shown = override ?? result.level;
  const [adjusting, setAdjusting] = useState(override !== undefined);

  return (
    <>
      <div className="assess-progress">
        <span className="muted small">
          Skill {index + 1} of {total}
        </span>
        <div className="assess-bar" aria-hidden="true">
          <span style={{ width: `${((index + (canContinue ? 1 : 0.5)) / total) * 100}%` }} />
        </div>
      </div>

      <div className="assess-layout">
        <Card title={skill} className="assess-questions">
          {evidence.length > 0 && (
            <p className="evidence small">
              On your profile: used on {evidence.map((p) => p.name).join(' and ')}.
            </p>
          )}
          {QUESTIONS.map((q, qi) => (
            <fieldset key={q.key} className="question">
              <legend>
                <span className="question-num">{qi + 1}</span>
                {q.prompt(skill)}
              </legend>
              <div className="answer-options">
                {q.options.map((o) => {
                  const inputId = `${formId}-${q.key}-${o.value}`;
                  return (
                    <label key={o.value} htmlFor={inputId} className={`answer${answers[q.key] === o.value ? ' on' : ''}`}>
                      <input
                        id={inputId}
                        type="radio"
                        name={`${formId}-${q.key}`}
                        checked={answers[q.key] === o.value}
                        onChange={() => onAnswer(q.key, o.value)}
                      />
                      <span>{o.label}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          ))}
        </Card>

        <aside className="assess-result card" aria-live="polite">
          <p className="result-eyebrow">{override ? 'Your level' : 'Suggested level'}</p>
          {shown ? (
            <>
              <div className="result-level">
                <LevelMeter level={shown} />
                <span>
                  <strong>
                    {shown} · {LEVEL_LABELS[shown]}
                  </strong>
                  <span className="muted small">{LEVEL_DESCRIPTIONS[shown]}</span>
                </span>
              </div>
              {override ? (
                <p className="muted small result-note">
                  You set this yourself.
                  {result.level && result.level !== override && <> The questions suggested {LEVEL_LABELS[result.level]}.</>}{' '}
                  <button type="button" className="link-button" onClick={() => { onClearOverride(); setAdjusting(false); }}>
                    Use the suggestion
                  </button>
                </p>
              ) : (
                <ul className="result-reasons small">
                  {result.reasons.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <p className="muted small result-empty">Answer the first two questions to see a suggestion.</p>
          )}

          <ol className="result-scale small">
            {([1, 2, 3, 4] as SkillLevel[]).map((l) => (
              <li key={l} className={shown === l ? 'on' : ''}>
                <strong>
                  {l} {LEVEL_LABELS[l]}
                </strong>
                <span className="muted">{LEVEL_DESCRIPTIONS[l]}</span>
              </li>
            ))}
          </ol>

          {adjusting ? (
            <div className="result-adjust">
              <p className="field-label">Pick the level yourself</p>
              <LevelPicker label={`Level for ${skill}`} value={override} onChange={onOverride} />
            </div>
          ) : (
            <button type="button" className="link-button result-adjust-toggle" onClick={() => setAdjusting(true)}>
              Doesn't fit? Pick the level yourself
            </button>
          )}
        </aside>
      </div>

      <div className="form-footer">
        <button type="button" className="btn btn-ghost" onClick={onBack}>
          Back
        </button>
        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={onSkip}>
            Skip {skill}
          </button>
          <button type="button" className="btn btn-primary" disabled={!canContinue} onClick={onNext}>
            {index === total - 1 ? 'Review' : 'Next skill'}
          </button>
        </div>
      </div>
    </>
  );
}

/* ---------- Step 3: review ---------- */

function ReviewStep({
  skills,
  levelOf,
  isOverride,
  reasonsOf,
  onEdit,
  onRemove,
  onBack,
  onSave,
}: {
  skills: string[];
  levelOf: (s: string) => SkillLevel | undefined;
  isOverride: (s: string) => boolean;
  reasonsOf: (s: string) => string[];
  onEdit: (i: number) => void;
  onRemove: (s: string) => void;
  onBack: () => void;
  onSave: () => void;
}) {
  return (
    <>
      <Card title="Skills to add" aside={<span className="muted small">{skills.length} skills</span>}>
        <ul className="review-list">
          {skills.map((s, i) => {
            const level = levelOf(s);
            return (
              <li key={s}>
                <div>
                  <strong>{s}</strong>
                  <p className="muted small">{isOverride(s) ? 'Level set by you' : reasonsOf(s).at(-1)}</p>
                </div>
                {level && (
                  <span className="review-level">
                    <LevelMeter level={level} focusable />
                    <span>{LEVEL_LABELS[level]}</span>
                  </span>
                )}
                <span className="review-actions">
                  <button type="button" className="btn btn-ghost btn-small" onClick={() => onEdit(i)}>
                    Change
                  </button>
                  <button type="button" className="btn btn-ghost btn-small" onClick={() => onRemove(s)} aria-label={`Remove ${s}`}>
                    Remove
                  </button>
                </span>
              </li>
            );
          })}
        </ul>
      </Card>

      <div className="form-footer">
        <button type="button" className="btn btn-ghost" onClick={onBack}>
          Back
        </button>
        <button type="button" className="btn btn-primary" onClick={onSave}>
          Add {skills.length} {skills.length === 1 ? 'skill' : 'skills'} to my profile
        </button>
      </div>
    </>
  );
}
