const ACRONYMS = new Set(['hr', 'it', 'hmo', 'nda', 'id', 'okr', 'kpi', 'cv']);

/**
 * Turns a stored enum ("PENDING_APPROVAL", "in-progress") into words a person
 * would read ("Pending approval", "In progress"). Text that already has mixed
 * case, such as "Annual Leave" or a job title, is returned untouched.
 */
export const humanize = (value?: string | null): string => {
  if (!value) return '';
  const isEnum = /^[A-Z0-9_-]+$/.test(value) || /^[a-z0-9_-]+$/.test(value);
  if (!isEnum) return value;
  const words = value.toLowerCase().split(/[_-]+/).filter(Boolean);
  return words
    .map((word, i) => {
      if (ACRONYMS.has(word)) return word.toUpperCase();
      return i === 0 ? word.charAt(0).toUpperCase() + word.slice(1) : word;
    })
    .join(' ');
};
