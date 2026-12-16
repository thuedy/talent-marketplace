import { Modal } from '../../shared/components/Modal';
import { TODAY, toISO } from '../../shared/lib/dates';
import type { PastProject } from '../talent/types';
import { toPastProject } from './projectDrafts';
import { ProjectDraftReview } from './ProjectDraftReview';
import { ProjectSourceForm } from './ProjectSourceForm';
import { useProjectImport } from './useProjectImport';
import './projectImport.css';

interface ProjectImportDialogProps {
  existing: PastProject[];
  onAdd: (projects: PastProject[]) => void;
  onClose: () => void;
}

export function ProjectImportDialog({ existing, onAdd, onClose }: ProjectImportDialogProps) {
  const { status, result, read, enterManually, startOver } = useProjectImport(existing);
  return (
    <Modal title="Add past projects" onClose={onClose}>
      {result ? (
        <ProjectDraftReview result={result} onBack={startOver} onAdd={(drafts) => onAdd(drafts.map((d) => toPastProject(d, toISO(TODAY))))} />
      ) : (
        <ProjectSourceForm status={status} onRead={(source) => void read(source)} onEnterManually={enterManually} onCancel={onClose} />
      )}
    </Modal>
  );
}
