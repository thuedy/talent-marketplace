const MAX_MATCHES = 8;

const simplify = (text: string) => text.trim().replace(/\s+/g, ' ').toLowerCase();

/** Catalogue skills containing the search, those starting with it first, minus skills already on the profile. */
export function matchSkills(catalog: string[], query: string, owned: string[], max = MAX_MATCHES): string[] {
  const search = simplify(query);
  if (!search) return [];
  const ownedNames = new Set(owned.map(simplify));
  const matches = catalog.filter((name) => !ownedNames.has(simplify(name)) && simplify(name).includes(search));
  const startsFirst = [
    ...matches.filter((name) => simplify(name).startsWith(search)),
    ...matches.filter((name) => !simplify(name).startsWith(search)),
  ];
  return startsFirst.slice(0, max);
}
