import { describe, expect, it } from 'vitest';
import { cleanTagNames, isValidTagName } from './productTags';

const known = [{ id: '1', name: 'Listrik', color: null }];

describe('cleanTagNames', () => {
  it('trims, splits on commas, ignores case duplicates and keeps the saved spelling', () => {
    expect(cleanTagNames([' listrik', 'Listrik ', 'Air,Gas', '', 'a'.repeat(41)], known)).toEqual([
      'Listrik',
      'Air',
      'Gas',
    ]);
  });
});

describe('isValidTagName', () => {
  it('rejects blank, too long and comma names', () => {
    expect(isValidTagName('a'.repeat(40))).toBe(true);
    expect(isValidTagName('  ')).toBe(false);
    expect(isValidTagName('a'.repeat(41))).toBe(false);
    expect(isValidTagName('a,b')).toBe(false);
  });
});
