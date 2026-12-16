/** Words that carry no search meaning. Anything else left over is searched for in profiles or reported back. */
export const IGNORED_WORDS = new Set(
  `a about all also am an and any anybody anyone are around as ask at be been being best but by can cannot capacity client clients
  compare could currently did do does doing done each either else ever everybody everyone experience experienced expert experts
  fit find for free from get give go goal goals good got great had has have he help her here hey hi him his how i if in into is
  it its just know knowing knows language languages level levels like list live lives located location look looking looks many
  match matching me more most much my need needed needs next no now of on one ones only open or our out over people person please
  possible preferably prefer prefers profile profiles project projects right role roles see she should show skill skilled skills so
  some somebody someone speak speaking speaks staff staffed start starting still strong such suggest suitable team tell than
  thanks that the their them then there these they this those to too up us use used uses using very want wanted wants was we well
  were what when where which while who whom whose will with work worked working works would yes you your
  able available availability based book booked booking bookings busy calendar colleague colleagues consultant consultants
  employee employees grow growing history improve interested learn learning least min minimum office past previous previously
  schedule speaker speakers tech stack time timeline week weeks years year background basic day days both between vs versus replace
  thank thx ok cheers
  risk risks wrong think opinion idea ideas brainstorm brainstorming challenge sure choose pick recommend recommendation recommended advice view
  option options decide let lets two three four build create put together
  replacement instead cover substitute similar alternative alternatives same develop get better`
    .split(/\s+/)
    .filter(Boolean),
);

export const LEVEL_WORDS: Record<string, number> = {
  basic: 1,
  strong: 3,
  advanced: 3,
  expert: 4,
  experts: 4,
};
