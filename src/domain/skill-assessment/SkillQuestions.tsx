import { useId } from 'react';
import { QUESTIONS, type Answers, type QuestionKey } from './skillAssessment';

interface SkillQuestionsProps {
  skill: string;
  answers: Answers;
  onAnswer: (key: QuestionKey, value: number) => void;
}

/** The four experience questions for one skill. */
export function SkillQuestions({ skill, answers, onAnswer }: SkillQuestionsProps) {
  const formId = useId();
  return (
    <>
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
    </>
  );
}
