import { Link } from 'react-router-dom';
import { AvailabilityChip } from '../availability/AvailabilityChip';
import { Avatar } from '../talent/Avatar';
import { useProfiles } from '../talent/ProfileStore';
import type { PersonResult, Reply } from './types';

const MAX_SHOWN = 6;

function PersonRow({ id, reason }: PersonResult) {
  const consultant = useProfiles().getConsultant(id);
  if (!consultant) return null;
  return (
    <li>
      <Link to={`/people/${id}`} className="chat-person">
        <Avatar consultant={consultant} size={34} />
        <span className="chat-person-body">
          <strong>{consultant.name}</strong>
          <span className="muted small">
            {consultant.seniority} {consultant.role} · {consultant.location}
          </span>
          {reason && <span className="small">{reason}</span>}
          <AvailabilityChip consultantId={id} />
        </span>
      </Link>
    </li>
  );
}

interface ChatReplyProps {
  reply: Reply;
}

export function ChatReply({ reply }: ChatReplyProps) {
  const { text, people, notes, ideas, action } = reply;
  const hidden = people.length - MAX_SHOWN;
  return (
    <div className="chat-reply">
      <p className="chat-text">{text}</p>
      {notes.map((n) => (
        <p key={n} className="muted small">
          {n}
        </p>
      ))}
      {people.length > 0 && (
        <ul className="chat-people">
          {people.slice(0, MAX_SHOWN).map((p) => (
            <PersonRow key={p.id} {...p} />
          ))}
        </ul>
      )}
      {hidden > 0 && <p className="muted small">And {hidden} more.</p>}
      {ideas.length > 0 && (
        <div className="chat-ideas">
          <p className="small">
            <strong>Worth considering</strong>
          </p>
          <ul>
            {ideas.map((idea) => (
              <li key={idea}>{idea}</li>
            ))}
          </ul>
        </div>
      )}
      {action && (
        <Link to={action.to} className="btn btn-small">
          {action.label}
        </Link>
      )}
    </div>
  );
}
