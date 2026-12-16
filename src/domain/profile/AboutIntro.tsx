import { useId, useLayoutEffect, useRef, useState } from 'react';

interface AboutIntroProps {
  text: string;
}

/** The "About me" text, cut to 3 lines with a Read more toggle when it's longer. */
export function AboutIntro({ text }: AboutIntroProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);
  const id = useId();

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => {
      if (!expanded) setOverflows(el.scrollHeight > el.clientHeight + 1);
    };
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [text, expanded]);

  return (
    <div className="profile-about">
      <div ref={ref} id={id} className={`profile-about-text${expanded ? ' expanded' : ''}`}>
        {text.split(/\n\s*\n/).map((para, i) => (
          <p key={i}>{para}</p>
        ))}
      </div>
      {(overflows || expanded) && (
        <button className="link-button small" aria-expanded={expanded} aria-controls={id} onClick={() => setExpanded(!expanded)}>
          {expanded ? 'Show less' : 'Read more'}
        </button>
      )}
    </div>
  );
}
