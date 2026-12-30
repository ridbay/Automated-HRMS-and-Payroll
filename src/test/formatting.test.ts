import { describe, expect, it } from 'vitest';
import { formatDate, formatDateRange, formatDays } from '../utils/formatDate';
import { humanize } from '../utils/humanize';

describe('formatDate', () => {
  it('reads a date-only string as that calendar day', () => {
    expect(formatDate('2026-12-30')).toBe('30 Dec 2026');
  });
  it('shows a dash for nothing, and returns text it cannot parse', () => {
    expect(formatDate(null)).toBe('—');
    expect(formatDate('soon')).toBe('soon');
  });
});

describe('formatDateRange', () => {
  it.each([
    ['2027-01-06', '2027-01-08', '6–8 Jan 2027'],
    ['2026-01-30', '2026-02-02', '30 Jan – 2 Feb 2026'],
    ['2026-12-30', '2027-01-02', '30 Dec 2026 – 2 Jan 2027'],
    ['2026-12-31', '2026-12-31', '31 Dec 2026'],
  ])('%s to %s is %s', (start, end, expected) => {
    expect(formatDateRange(start, end)).toBe(expected);
  });
});

it('formatDays handles the singular', () => {
  expect([formatDays(1), formatDays(0.5), formatDays(3)]).toEqual(['1 day', '0.5 days', '3 days']);
});

describe('humanize', () => {
  it.each([
    ['HR_ADMIN', 'HR admin'],
    ['pending_approval', 'Pending approval'],
    ['Annual Leave', 'Annual Leave'],
  ])('%s reads as %s', (input, expected) => {
    expect(humanize(input)).toBe(expected);
  });
  it('returns an empty string for nothing', () => {
    expect(humanize(undefined)).toBe('');
  });
});
