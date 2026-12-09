import { fromToday } from '../lib/dates';
import type { Absence, AbsenceType, Assignment, Consultant, Project, SkillLevel } from './types';

/**
 * Mock data. Every date is relative to today, so the demo never goes stale.
 * Day offsets are inclusive: an assignment ending at offset 37 has its last day 37 days from today.
 */

/** The consultant the prototype is "signed in" as (journey 2). */
export const ME_ID = 'aino-laine';

export const projects: Project[] = [
  { id: 'p-aurora', name: 'Mobile banking app renewal', client: 'Aurora Bank' },
  { id: 'p-helio', name: 'Customer self-service portal', client: 'Helio Energy' },
  { id: 'p-northwind', name: 'Fleet data platform', client: 'Northwind Logistics' },
  { id: 'p-lumo', name: 'Patient booking service', client: 'Lumo Health' },
  { id: 'p-riverside', name: 'Journey planner redesign', client: 'Riverside Transit' },
  { id: 'p-polar', name: 'Loyalty analytics', client: 'Polar Retail' },
  { id: 'p-kide', name: 'Claims self-service', client: 'Kide Insurance' },
  { id: 'p-saga', name: 'Design system', client: 'Saga Media' },
];

let assignmentSeq = 0;
function a(
  consultantId: string,
  projectId: string,
  allocation: number,
  startOffset: number,
  endOffset: number,
  status: Assignment['status'] = 'confirmed',
): Assignment {
  assignmentSeq += 1;
  return {
    id: `as-${assignmentSeq}`,
    consultantId,
    projectId,
    allocation,
    start: fromToday(startOffset),
    end: fromToday(endOffset),
    status,
  };
}

export const assignments: Assignment[] = [
  // Design
  a('maija-korhonen', 'p-aurora', 100, -120, 37),
  a('maija-korhonen', 'p-saga', 40, 38, 130),
  a('daniel-okafor', 'p-lumo', 50, -60, 100),
  a('sofia-lindqvist', 'p-saga', 100, -30, 150),
  a('aino-laine', 'p-kide', 50, 21, 110, 'tentative'),
  a('tomas-ferreira', 'p-polar', 60, -40, 45),
  a('tomas-ferreira', 'p-riverside', 60, -10, 70), // overlaps with Polar: overbooked
  a('emma-virtanen', 'p-aurora', 100, -90, 80),
  a('lukas-becker', 'p-riverside', 100, -100, 37),
  a('lukas-becker', 'p-kide', 50, 38, 130, 'tentative'),
  // Development
  a('mikko-heikkinen', 'p-helio', 100, -200, 170),
  a('priya-raman', 'p-northwind', 100, -150, 60),
  a('jonas-berg', 'p-aurora', 60, -50, 90),
  a('elina-makinen', 'p-aurora', 100, -120, 29),
  a('oskar-nieminen', 'p-lumo', 100, -60, 70),
  a('oskar-nieminen', 'p-kide', 100, 71, 180, 'tentative'),
  a('hannah-schmidt', 'p-helio', 50, -80, 100),
  a('hannah-schmidt', 'p-northwind', 50, -20, 120),
  a('ville-salonen', 'p-kide', 80, -30, 55),
  a('leila-haddad', 'p-riverside', 100, -60, 20),
  // Data
  a('antti-rantanen', 'p-polar', 100, -100, 140),
  a('chloe-martin', 'p-northwind', 70, -40, 110),
  a('sami-koskinen', 'p-northwind', 100, -60, 45),
  a('sami-koskinen', 'p-polar', 50, 46, 160, 'tentative'),
  a('ingrid-solberg', 'p-polar', 50, -20, 75),
  a('ingrid-solberg', 'p-helio', 30, 10, 60, 'tentative'),
  a('noah-fischer', 'p-polar', 100, -30, 60),
];

let absenceSeq = 0;
function off(consultantId: string, type: AbsenceType, startOffset: number, endOffset: number): Absence {
  absenceSeq += 1;
  return { id: `ab-${absenceSeq}`, consultantId, type, start: fromToday(startOffset), end: fromToday(endOffset) };
}

export const absences: Absence[] = [
  off('maija-korhonen', 'Holiday', 13, 24),
  off('daniel-okafor', 'Holiday', 14, 21),
  off('lukas-becker', 'Holiday', 13, 24),
  off('elina-makinen', 'Parental leave', 30, 210),
  off('leila-haddad', 'Training', 21, 25),
  off('noah-fischer', 'Holiday', 14, 21),
  off('sofia-lindqvist', 'Holiday', 60, 69),
];

type SkillTuple = [string, SkillLevel];
const s = (list: SkillTuple[]) => list.map(([name, level]) => ({ name, level }));

/** Past project with start/end given in days from today (negative = in the past). */
function past(name: string, client: string, role: string, startOffset: number, endOffset: number, summary: string) {
  return { name, client, role, start: fromToday(startOffset), end: fromToday(endOffset), summary };
}

export const consultants: Consultant[] = [
  // ---------- Design ----------
  {
    id: 'maija-korhonen',
    lastUpdated: fromToday(-12),
    name: 'Maija Korhonen',
    role: 'Service Designer',
    seniority: 'Senior',
    practice: 'Design',
    location: 'Helsinki',
    languages: ['Finnish', 'English', 'Swedish'],
    skills: s([
      ['Service design', 4],
      ['User research', 4],
      ['Workshop facilitation', 4],
      ['Prototyping', 3],
      ['Figma', 3],
      ['Accessibility', 2],
      ['Design leadership', 3],
    ]),
    goals: {
      skillsToGrow: ['Design leadership', 'Business design'],
      preferredNextProject: 'A public sector service where I can lead the design team.',
    },
    pastProjects: [
      past('Hospital discharge service', 'Lumo Health', 'Lead service designer', -650, -430, 'Redesigned the discharge journey with nurses and patients.'),
      past('Digital library services', 'City Library Network', 'Service designer', -420, -130, 'Designed the new loan and reservation flow across branches.'),
    ],
  },
  {
    id: 'daniel-okafor',
    lastUpdated: fromToday(-24),
    name: 'Daniel Okafor',
    role: 'UX Designer',
    seniority: 'Senior',
    practice: 'Design',
    location: 'Berlin',
    languages: ['English', 'German'],
    skills: s([
      ['UX design', 4],
      ['Interaction design', 4],
      ['Usability testing', 3],
      ['Figma', 4],
      ['Design systems', 3],
      ['Accessibility', 3],
    ]),
    goals: {
      skillsToGrow: ['Service design', 'Workshop facilitation'],
      preferredNextProject: 'Healthcare or mobility, ideally with direct access to end users.',
    },
    pastProjects: [
      past('Car sharing app', 'Mobilo', 'Senior UX designer', -620, -340, 'Redesigned booking and unlocking; drop-off fell by a third.'),
      past('E-commerce checkout', 'Nordlicht Home', 'UX designer', -330, -70, 'Simplified checkout and led weekly usability tests.'),
    ],
  },
  {
    id: 'sofia-lindqvist',
    lastUpdated: fromToday(-45),
    name: 'Sofia Lindqvist',
    role: 'UI Designer',
    seniority: 'Senior',
    practice: 'Design',
    location: 'Stockholm',
    languages: ['Swedish', 'English'],
    skills: s([
      ['UI design', 4],
      ['Visual design', 4],
      ['Design systems', 4],
      ['Figma', 4],
      ['Motion design', 3],
      ['Accessibility', 3],
    ]),
    goals: {
      skillsToGrow: ['Frontend development', 'Design tokens'],
      preferredNextProject: 'A design system that ships as code, working closely with developers.',
    },
    pastProjects: [
      past('Brand refresh for web and app', 'Saga Media', 'Visual designer', -300, -40, 'Created the new visual language and component library.'),
    ],
  },
  {
    id: 'aino-laine',
    lastUpdated: fromToday(-3),
    name: 'Aino Laine',
    role: 'Service Designer',
    seniority: 'Mid',
    practice: 'Design',
    location: 'Tampere',
    languages: ['Finnish', 'English'],
    skills: s([
      ['Service design', 3],
      ['User research', 3],
      ['Workshop facilitation', 2],
      ['Prototyping', 3],
      ['Figma', 3],
      ['Content design', 2],
    ]),
    goals: {
      skillsToGrow: ['Workshop facilitation', 'Business design'],
      preferredNextProject: 'A project with lots of customer contact, where I can facilitate workshops.',
    },
    pastProjects: [
      past('Customer self-service portal', 'Helio Energy', 'Service designer', -200, -3, 'Ran discovery interviews and designed the move-in / move-out service.'),
      past('Student services', 'Tampere Polytechnic', 'Junior service designer', -480, -210, 'Prototyped a new student support chat with the support team.'),
    ],
  },
  {
    id: 'tomas-ferreira',
    lastUpdated: fromToday(-230),
    name: 'Tomás Ferreira',
    role: 'UX Designer',
    seniority: 'Mid',
    practice: 'Design',
    location: 'Munich',
    languages: ['Portuguese', 'English', 'German'],
    skills: s([
      ['UX design', 3],
      ['Interaction design', 3],
      ['Prototyping', 3],
      ['Figma', 3],
      ['Data visualisation', 2],
    ]),
    goals: {
      skillsToGrow: ['Data visualisation', 'User research'],
      preferredNextProject: 'One project at a time, please. Something with dashboards or data.',
    },
    pastProjects: [
      past('Ticket machine UI', 'Riverside Transit', 'UX designer', -280, -50, 'Designed the touch UI for new ticket machines.'),
    ],
  },
  {
    id: 'emma-virtanen',
    lastUpdated: fromToday(-6),
    name: 'Emma Virtanen',
    role: 'UX Designer',
    seniority: 'Junior',
    practice: 'Design',
    location: 'Helsinki',
    languages: ['Finnish', 'English'],
    skills: s([
      ['UX design', 2],
      ['UI design', 2],
      ['Figma', 3],
      ['Usability testing', 2],
      ['Prototyping', 2],
    ]),
    goals: {
      skillsToGrow: ['User research', 'Accessibility'],
      preferredNextProject: 'A team with a senior designer I can learn from.',
    },
    pastProjects: [
      past('Internal tools design', 'Futura Group', 'Design trainee', -260, -95, 'Designed screens for an internal HR tool.'),
    ],
  },
  {
    id: 'lukas-becker',
    lastUpdated: fromToday(-70),
    name: 'Lukas Becker',
    role: 'Product Designer',
    seniority: 'Senior',
    practice: 'Design',
    location: 'Munich',
    languages: ['German', 'English'],
    skills: s([
      ['Product design', 4],
      ['UX design', 4],
      ['Service design', 3],
      ['Prototyping', 4],
      ['Figma', 4],
      ['Product strategy', 3],
    ]),
    goals: {
      skillsToGrow: ['Product strategy', 'Design leadership'],
      preferredNextProject: 'Early-stage product work: from idea to first release.',
    },
    pastProjects: [
      past('Energy usage insights', 'Helio Energy', 'Lead product designer', -700, -410, 'Took the energy insights feature from concept to launch.'),
      past('Smart home app', 'Kotiva', 'Product designer', -400, -110, 'Shaped the MVP and ran concept tests with early users.'),
    ],
  },

  // ---------- Development ----------
  {
    id: 'mikko-heikkinen',
    lastUpdated: fromToday(-400),
    name: 'Mikko Heikkinen',
    role: 'Full-stack Developer',
    seniority: 'Senior',
    practice: 'Development',
    location: 'Helsinki',
    languages: ['Finnish', 'English'],
    skills: s([
      ['TypeScript', 4],
      ['React', 4],
      ['Node.js', 4],
      ['PostgreSQL', 3],
      ['AWS', 3],
      ['GraphQL', 3],
    ]),
    goals: {
      skillsToGrow: ['Technical leadership', 'Rust'],
      preferredNextProject: 'Tech lead role in a new product team.',
    },
    pastProjects: [
      past('Field service app', 'Northwind Logistics', 'Senior developer', -760, -570, 'Built the offline-first app for field technicians.'),
      past('Online grocery store', 'Polar Retail', 'Full-stack developer', -560, -210, 'Built the product search and checkout.'),
    ],
  },
  {
    id: 'priya-raman',
    lastUpdated: fromToday(-16),
    name: 'Priya Raman',
    role: 'Backend Developer',
    seniority: 'Senior',
    practice: 'Development',
    location: 'London',
    languages: ['English', 'Tamil'],
    skills: s([
      ['Java', 4],
      ['Kotlin', 4],
      ['PostgreSQL', 3],
      ['Kubernetes', 3],
      ['AWS', 3],
      ['Event-driven architecture', 4],
    ]),
    goals: {
      skillsToGrow: ['Go', 'Data engineering'],
      preferredNextProject: 'Large-scale backend systems, ideally in logistics or energy.',
    },
    pastProjects: [
      past('Payments platform', 'Aurora Bank', 'Senior backend developer', -520, -160, 'Designed the event pipeline for real-time card payments.'),
    ],
  },
  {
    id: 'jonas-berg',
    lastUpdated: fromToday(-95),
    name: 'Jonas Berg',
    role: 'Frontend Developer',
    seniority: 'Mid',
    practice: 'Development',
    location: 'Stockholm',
    languages: ['Swedish', 'English'],
    skills: s([
      ['React', 3],
      ['TypeScript', 3],
      ['Next.js', 3],
      ['Accessibility', 3],
      ['CSS', 4],
    ]),
    goals: {
      skillsToGrow: ['React Native', 'Design systems'],
      preferredNextProject: 'A frontend-heavy project where accessibility matters.',
    },
    pastProjects: [
      past('Public service website', 'Swedish Housing Agency', 'Frontend developer', -330, -60, 'Built an accessible website that meets WCAG 2.2 AA.'),
    ],
  },
  {
    id: 'elina-makinen',
    lastUpdated: fromToday(-200),
    name: 'Elina Mäkinen',
    role: 'Mobile Developer',
    seniority: 'Mid',
    practice: 'Development',
    location: 'Tampere',
    languages: ['Finnish', 'English'],
    skills: s([
      ['Swift', 3],
      ['Kotlin', 3],
      ['React Native', 3],
      ['TypeScript', 2],
      ['CI/CD', 2],
    ]),
    goals: {
      skillsToGrow: ['Mobile architecture', 'Swift'],
      preferredNextProject: 'Back from parental leave in the summer: a native mobile project.',
    },
    pastProjects: [
      past('Fitness tracking app', 'Pulse Sports', 'Mobile developer', -480, -130, 'Built workout tracking for iOS and Android.'),
    ],
  },
  {
    id: 'oskar-nieminen',
    lastUpdated: fromToday(-2),
    name: 'Oskar Nieminen',
    role: 'Frontend Developer',
    seniority: 'Junior',
    practice: 'Development',
    location: 'Helsinki',
    languages: ['Finnish', 'Swedish', 'English'],
    skills: s([
      ['React', 2],
      ['TypeScript', 2],
      ['CSS', 3],
      ['Testing', 2],
    ]),
    goals: {
      skillsToGrow: ['TypeScript', 'Node.js'],
      preferredNextProject: 'Pairing with experienced developers on a full-stack team.',
    },
    pastProjects: [
      past('Company website', 'Kide Insurance', 'Developer trainee', -240, -70, 'Built content pages and the quote calculator.'),
    ],
  },
  {
    id: 'hannah-schmidt',
    lastUpdated: fromToday(-130),
    name: 'Hannah Schmidt',
    role: 'Cloud Engineer',
    seniority: 'Senior',
    practice: 'Development',
    location: 'Berlin',
    languages: ['German', 'English'],
    skills: s([
      ['AWS', 4],
      ['Azure', 3],
      ['Terraform', 4],
      ['Kubernetes', 4],
      ['CI/CD', 4],
      ['Security', 3],
    ]),
    goals: {
      skillsToGrow: ['Platform engineering', 'FinOps'],
      preferredNextProject: 'Building an internal developer platform.',
    },
    pastProjects: [
      past('Cloud migration', 'Riverside Transit', 'Cloud architect', -300, -90, 'Moved 40 services from on-premise to AWS.'),
      past('Kubernetes platform', 'Bayern Mobil', 'DevOps engineer', -500, -100, 'Set up the shared Kubernetes platform for 15 teams.'),
    ],
  },
  {
    id: 'ville-salonen',
    lastUpdated: fromToday(-210),
    name: 'Ville Salonen',
    role: 'Backend Developer',
    seniority: 'Mid',
    practice: 'Development',
    location: 'Tampere',
    languages: ['Finnish', 'English'],
    skills: s([
      ['Python', 3],
      ['Node.js', 3],
      ['PostgreSQL', 3],
      ['Docker', 3],
      ['GraphQL', 2],
    ]),
    goals: {
      skillsToGrow: ['AWS', 'System design'],
      preferredNextProject: 'Integrations-heavy backend work.',
    },
    pastProjects: [
      past('Policy admin integrations', 'Kide Insurance', 'Backend developer', -760, -380, 'Built integrations to the policy system.'),
      past('Booking API', 'Lakeside Hotels', 'Backend developer', -360, -40, 'Built the booking API used by three hotel chains.'),
    ],
  },
  {
    id: 'leila-haddad',
    lastUpdated: fromToday(-9),
    name: 'Leila Haddad',
    role: 'Full-stack Developer',
    seniority: 'Junior',
    practice: 'Development',
    location: 'London',
    languages: ['English', 'French', 'Arabic'],
    skills: s([
      ['TypeScript', 2],
      ['React', 2],
      ['Node.js', 2],
      ['PostgreSQL', 1],
      ['Testing', 2],
    ]),
    goals: {
      skillsToGrow: ['Backend development', 'AWS'],
      preferredNextProject: 'A product team that ships often.',
    },
    pastProjects: [
      past('Volunteer platform', 'Helping Hands Charity', 'Junior developer', -220, -70, 'Built sign-up and shift booking for volunteers.'),
    ],
  },

  // ---------- Data ----------
  {
    id: 'antti-rantanen',
    lastUpdated: fromToday(-28),
    name: 'Antti Rantanen',
    role: 'Data Scientist',
    seniority: 'Senior',
    practice: 'Data',
    location: 'Helsinki',
    languages: ['Finnish', 'English'],
    skills: s([
      ['Machine learning', 4],
      ['Python', 4],
      ['Statistics', 4],
      ['SQL', 3],
      ['Databricks', 3],
    ]),
    goals: {
      skillsToGrow: ['MLOps', 'Data strategy'],
      preferredNextProject: 'Forecasting or optimisation for a retail or energy client.',
    },
    pastProjects: [
      past('Route optimisation', 'Northwind Logistics', 'Lead data scientist', -760, -490, 'Cut delivery distance by 8% with a route optimisation model.'),
      past('Demand forecasting', 'Helio Energy', 'Data scientist', -480, -120, 'Hourly demand forecast model now used in production.'),
    ],
  },
  {
    id: 'chloe-martin',
    lastUpdated: fromToday(-60),
    name: 'Chloe Martin',
    role: 'Data Engineer',
    seniority: 'Senior',
    practice: 'Data',
    location: 'London',
    languages: ['English', 'French'],
    skills: s([
      ['Spark', 4],
      ['Python', 4],
      ['SQL', 4],
      ['Airflow', 3],
      ['Snowflake', 3],
      ['dbt', 3],
    ]),
    goals: {
      skillsToGrow: ['Data mesh', 'Streaming'],
      preferredNextProject: 'Setting up a modern data platform from scratch.',
    },
    pastProjects: [
      past('Customer data platform', 'Saga Media', 'Lead data engineer', -420, -50, 'Built the customer data platform on Snowflake and dbt.'),
    ],
  },
  {
    id: 'sami-koskinen',
    lastUpdated: fromToday(-19),
    name: 'Sami Koskinen',
    role: 'Data Engineer',
    seniority: 'Mid',
    practice: 'Data',
    location: 'Tampere',
    languages: ['Finnish', 'English'],
    skills: s([
      ['Python', 3],
      ['SQL', 3],
      ['dbt', 3],
      ['Airflow', 2],
      ['Azure', 2],
    ]),
    goals: {
      skillsToGrow: ['Spark', 'Data modelling'],
      preferredNextProject: 'A project with a senior data engineer to learn from.',
    },
    pastProjects: [
      past('Finance reporting', 'Polar Retail', 'Data engineer', -330, -70, 'Built the dbt models for monthly finance reporting.'),
    ],
  },
  {
    id: 'ingrid-solberg',
    lastUpdated: fromToday(-300),
    name: 'Ingrid Solberg',
    role: 'Analytics Engineer',
    seniority: 'Mid',
    practice: 'Data',
    location: 'Stockholm',
    languages: ['Norwegian', 'Swedish', 'English'],
    skills: s([
      ['dbt', 3],
      ['SQL', 4],
      ['Power BI', 3],
      ['Data visualisation', 3],
      ['Python', 2],
    ]),
    goals: {
      skillsToGrow: ['Python', 'Statistics'],
      preferredNextProject: 'Turning messy data into dashboards people actually use.',
    },
    pastProjects: [
      past('Sales reporting', 'Nordlicht Home', 'Analytics engineer', -300, -30, 'Replaced 30 spreadsheets with one Power BI report.'),
    ],
  },
  {
    id: 'noah-fischer',
    lastUpdated: fromToday(-1),
    name: 'Noah Fischer',
    role: 'Data Analyst',
    seniority: 'Junior',
    practice: 'Data',
    location: 'Berlin',
    languages: ['German', 'English'],
    skills: s([
      ['SQL', 2],
      ['Python', 2],
      ['Power BI', 2],
      ['Data visualisation', 2],
      ['Statistics', 1],
    ]),
    goals: {
      skillsToGrow: ['Machine learning', 'dbt'],
      preferredNextProject: 'Analytics work with a clear business question.',
    },
    pastProjects: [
      past('Marketing analytics', 'Nordlicht Home', 'Junior data analyst', -250, -40, 'Analysed campaign results for the marketing team.'),
    ],
  },
];

/** Extra skills people can pick when editing, on top of those already in use. */
const EXTRA_SKILLS = [
  'Business design',
  'Design tokens',
  'Content design',
  'Frontend development',
  'Backend development',
  'Technical leadership',
  'Rust',
  'Go',
  'Data engineering',
  'Mobile architecture',
  'Platform engineering',
  'FinOps',
  'System design',
  'MLOps',
  'Data strategy',
  'Data mesh',
  'Streaming',
  'Data modelling',
];

export const SKILL_CATALOG: string[] = Array.from(
  new Set([...consultants.flatMap((c) => c.skills.map((sk) => sk.name)), ...EXTRA_SKILLS]),
).sort((x, y) => x.localeCompare(y));

export function projectById(id: string): Project | undefined {
  return projects.find((p) => p.id === id);
}
