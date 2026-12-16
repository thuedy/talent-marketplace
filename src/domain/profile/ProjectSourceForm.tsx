import { useId, useState } from 'react';
import { MAX_TEXT_CHARS } from './projectAiContract';
import { ACCEPTED_FILES, checkSourceFile } from './projectSource';
import type { ImportStatus, ProjectSource } from './useProjectImport';

interface ProjectSourceFormProps {
  status: ImportStatus;
  onRead: (source: ProjectSource) => void;
  onEnterManually: () => void;
  onCancel: () => void;
}

export function ProjectSourceForm({ status, onRead, onEnterManually, onCancel }: ProjectSourceFormProps) {
  const id = useId();
  const [text, setText] = useState('');
  const [file, setFile] = useState<File | undefined>();
  const [fileProblem, setFileProblem] = useState('');
  const working = status.state === 'working';
  const canRead = (text.trim().length > 0 || !!file) && !working;

  const pick = (picked: File | undefined) => {
    if (!picked) return;
    const check = checkSourceFile(picked);
    setFileProblem('problem' in check ? check.problem : '');
    setFile('problem' in check ? undefined : picked);
  };

  return (
    <>
      <p className="muted small skill-check-intro">
        Describe your projects, or upload your CV. AI drafts them for you to check before anything is added. Or{' '}
        <button type="button" className="link-button" onClick={onEnterManually}>
          enter the details yourself
        </button>
        .
      </p>
      <label className="field-label" htmlFor={`${id}-text`}>
        <span className="ai-mark" aria-hidden="true">✦</span> Tell us about a project
      </label>
      <textarea
        id={`${id}-text`}
        className="project-source-text"
        rows={6}
        maxLength={MAX_TEXT_CHARS}
        value={text}
        placeholder="e.g. From March to June 2026 I was the service designer on Helio Energy’s customer portal. I ran interviews with customers and designed the move-in flow in Figma."
        onChange={(e) => setText(e.target.value)}
      />

      <div className="project-source-file">
        <label className="btn btn-small">
          <span aria-hidden="true">↑</span> Upload a CV or file
          <input type="file" accept={ACCEPTED_FILES} className="visually-hidden" onChange={(e) => pick(e.target.files?.[0])} />
        </label>
        {file ? (
          <span className="removable-tag">
            {file.name}
            <button type="button" aria-label={`Remove ${file.name}`} onClick={() => setFile(undefined)}>
              ×
            </button>
          </span>
        ) : (
          <span className="muted small">PDF, text or Markdown, up to 2.5 MB</span>
        )}
      </div>

      <div className="skill-check-foot" aria-live="polite">
        <div>
          {fileProblem && <p className="field-error">{fileProblem}</p>}
          {status.state === 'failed' && (
            <p className="field-error">
              {status.message}{' '}
              <button type="button" className="link-button" onClick={onEnterManually}>
                Enter it yourself
              </button>
            </p>
          )}
          {working && <p className="muted small">Reading{file ? ` ${file.name}` : ''}… this can take a few seconds.</p>}
        </div>
        <div className="form-actions">
          <button type="button" className="btn btn-ghost btn-small" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary btn-small" disabled={!canRead} onClick={() => onRead({ text, file })}>
            {working ? 'Reading…' : 'Find projects'}
          </button>
        </div>
      </div>
    </>
  );
}
