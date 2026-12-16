import type { Consultant } from './types';

interface AvatarProps {
  consultant: Consultant;
  size?: number;
}

const FONT_TO_SIZE_RATIO = 0.38;

export function Avatar({ consultant, size = 44 }: AvatarProps) {
  const initials = consultant.name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('');
  return (
    <span
      className={`avatar avatar-${consultant.practice.toLowerCase()}`}
      style={{ width: size, height: size, fontSize: size * FONT_TO_SIZE_RATIO }}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}
