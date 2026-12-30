import { describe, expect, it } from 'vitest';
import { validateTagName } from './settingRules';

describe('validateTagName', () => {
  it('requires at most 40 characters and no comma', () => {
    expect(validateTagName(' ')).toBe('validation.tagNameRequired');
    expect(validateTagName('a'.repeat(41))).toBe('validation.tagNameTooLong');
    expect(validateTagName('a,b')).toBe('validation.tagNameComma');
    expect(validateTagName(`  ${'a'.repeat(40)}  `)).toBeNull();
  });
});
