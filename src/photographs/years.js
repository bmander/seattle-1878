// The years of the timelines, from the first photograph to the last ones.
export const FROM = 1859, TO = 1894, LAST_PRINT = 1893.4;
// Where a date lies on a line between them, from 0 to 1. Without a date it is the end given.
export const share = (year, open = FROM) => (Math.max(FROM, Math.min(TO, year ?? open)) - FROM) / (TO - FROM);
// Whether the date of a photograph can be off by more than four years, or has an open end.
export const loose = ({ taken: [a, b] = [] }) => a == null || b == null || b - a > 4;
