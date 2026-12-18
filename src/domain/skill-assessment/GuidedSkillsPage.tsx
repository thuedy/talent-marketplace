import { useReducer } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { EmptyState } from '../../shared/components/EmptyState';
import { useProfiles } from '../talent/ProfileStore';
import './guidedSkills.css';
import {
  INITIAL_GUIDED_SKILLS,
  assessmentOf,
  currentSkill,
  guidedSkillsReducer,
  isAssessed,
  isOverridden,
  levelOf,
  skillsToAdd,
  type GuidedStep,
} from './guidedSkillsFlow';
import { ChooseStep } from './ChooseStep';
import { AssessStep } from './AssessStep';
import { ReviewStep } from './ReviewStep';

interface NavState {
  listSearch?: string;
  from?: 'edit' | 'profile';
}

const STEPS: { id: GuidedStep; label: string }[] = [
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

  const [flow, dispatch] = useReducer(guidedSkillsReducer, INITIAL_GUIDED_SKILLS);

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

  const skill = currentSkill(flow);
  const remove = (name: string) => dispatch({ type: 'remove', skill: name });

  const save = () => {
    const added = skillsToAdd(flow);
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

  const stepIndex = STEPS.findIndex((s) => s.id === flow.step);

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

      {flow.step === 'choose' && (
        <ChooseStep
          consultant={consultant}
          everyone={consultants}
          selected={flow.selected}
          onToggle={(name) => dispatch({ type: 'toggle', skill: name })}
          onAdd={(name) => dispatch({ type: 'add', skill: name })}
          onNext={() => dispatch({ type: 'startAssessing' })}
          cancelPath={backPath}
          listSearch={nav.listSearch}
        />
      )}

      {flow.step === 'assess' && skill && (
        <AssessStep
          key={skill}
          consultant={consultant}
          skill={skill}
          index={flow.current}
          total={flow.selected.length}
          answers={flow.answers[skill] ?? {}}
          override={flow.overrides[skill]}
          onAnswer={(key, value) => dispatch({ type: 'answer', key, value })}
          onFill={(answers) => dispatch({ type: 'fill', answers })}
          onOverride={(level) => dispatch({ type: 'override', level })}
          onClearOverride={() => dispatch({ type: 'clearOverride' })}
          canContinue={isAssessed(flow, skill)}
          onBack={() => dispatch({ type: 'back' })}
          onSkip={() => remove(skill)}
          onNext={() => dispatch({ type: 'next' })}
        />
      )}

      {flow.step === 'review' && (
        <ReviewStep
          skills={flow.selected}
          levelOf={(s) => levelOf(flow, s)}
          isOverride={(s) => isOverridden(flow, s)}
          reasonsOf={(s) => assessmentOf(flow, s).reasons}
          onEdit={(index) => dispatch({ type: 'edit', index })}
          onRemove={remove}
          onBack={() => dispatch({ type: 'backFromReview' })}
          onSave={save}
        />
      )}
    </div>
  );
}
