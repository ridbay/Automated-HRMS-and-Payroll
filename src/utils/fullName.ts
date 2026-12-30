/** "Ada Lovelace" from separate name parts, without a stray "undefined" or "null". */
export const fullName = (person?: { name?: string | null; lastName?: string | null } | null): string =>
  [person?.name, person?.lastName].filter(Boolean).join(' ');
