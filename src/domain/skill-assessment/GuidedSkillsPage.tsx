import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { EmptyState } from '../../shared/components/EmptyState';
import { useProfiles } from '../talent/ProfileStore';
import type { SkillLevel } from '../talent/types';
import './guidedSkills.css';
import { assess, type Answers } from './skillAssessment';
import { ChooseStep } from './ChooseStep';
import { AssessStep } from './AssessStep';
import { ReviewStep } from './ReviewStep';

type Step = 'choose' | 'assess' | 'review';

interface NavState {
  listSearch?: string;
  from?: 'edit' | 'profile';
  /** Skills picked before arriving (e.g. a recommendation's +): start straight at their questions. */
  preselect?: string[];
}

const STEPS: { id: Step; label: string }[] = [
  { id: 'choose', label: 'Choose skills' },
  { id: 'assess', label: 'Your experience' },
  { id: 'review', label: 'Review' },
];

export function GuidedSkillsPage() {
  const { id = '' } = useParams();
  const { consultants, getConsultant, updateConsultant } = useProfiles();
  const navigate = useNavigate();
  const nav = (useLocation().state ?? {}) as NavState;
  const consultant = getConsultant(id);

  const [step, setStep] = useState<Step>(nav.preselect?.length ? 'assess' : 'choose');
  const [selected, setSelected] = useState<string[]>(nav.preselect ?? []);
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
