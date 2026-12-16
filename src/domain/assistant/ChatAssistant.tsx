import { useRef, useState } from 'react';
import { useChat } from './useChat';
import { ChatIcon } from './ChatIcons';
import { ChatPanel } from './ChatPanel';
import './chat.css';

export function ChatAssistant() {
  const [open, setOpen] = useState(false);
  const chat = useChat();
  const launcherRef = useRef<HTMLButtonElement>(null);

  const close = () => {
    setOpen(false);
    launcherRef.current?.focus();
  };

  return (
    <>
      <button ref={launcherRef} className="btn btn-primary chat-launcher" aria-expanded={open} onClick={() => setOpen(!open)}>
        <ChatIcon />
        Ask
      </button>
      {open && <ChatPanel chat={chat} onClose={close} />}
    </>
  );
}
