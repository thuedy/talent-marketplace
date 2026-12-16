import { useMemo } from 'react';
import { projectById } from '../talent/mock';
import { absencesFor, assignmentsFor, clampToHorizon } from './availability';
import { HORIZON_DAYS, dayOffset, formatLongRange, formatRange } from '../../shared/lib/dates';

export interface Row {
  id: string;
  kind: 'confirmed' | 'tentative' | 'absence';
  title: string;
  subtitle: string;
  barText: string;
  tooltip: string;
  from: number;
  to: number;
  startsBefore: boolean;
  endsAfter: boolean;
}

/** Bars too short to hold their text get the label beside them. */
export const isNarrow = (r: Row) => r.to - r.from + 1 < 28;

export function useRows(consultantId: string): Row[] {
  return useMemo(() => {
    const rows: Row[] = [];
    for (const asg of assignmentsFor(consultantId)) {
      const r = clampToHorizon(asg.start, asg.end);
      if (!r) continue;
      const project = projectById(asg.projectId);
      const status = asg.status === 'tentative' ? 'Tentative' : 'Confirmed';
      rows.push({
        id: asg.id,
        kind: asg.status,
        title: project?.name ?? asg.projectId,
        subtitle: `${project?.client ?? ''} · ${status}`,
        barText: `${asg.allocation}% · ${formatRange(asg.start, asg.end)}`,
        tooltip: `${project?.client}: ${project?.name}\n${status}, ${asg.allocation}%\n${formatLongRange(asg.start, asg.end)}`,
        ...r,
        startsBefore: dayOffset(asg.start) < 0,
        endsAfter: r.to === HORIZON_DAYS - 1,
      });
    }
    for (const ab of absencesFor(consultantId)) {
      const r = clampToHorizon(ab.start, ab.end);
      if (!r) continue;
      rows.push({
        id: ab.id,
        kind: 'absence',
        title: ab.type,
        subtitle: 'Absence',
        barText: formatRange(ab.start, ab.end),
        tooltip: `${ab.type}\n${formatLongRange(ab.start, ab.end)}`,
        ...r,
        startsBefore: false,
        endsAfter: r.to === HORIZON_DAYS - 1,
      });
    }
    return rows.sort((a, b) => a.from - b.from || (a.kind === 'absence' ? 1 : -1));
  }, [consultantId]);
}
