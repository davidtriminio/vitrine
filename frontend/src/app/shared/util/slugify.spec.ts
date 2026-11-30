import { describe, expect, it } from 'vitest';
import { slugify } from './slugify';

describe('slugify', () => {
  it('lowercases, removes accents and joins words with hyphens', () => {
    expect(slugify('San Valentín')).toBe('san-valentin');
    expect(slugify('Día de la madre')).toBe('dia-de-la-madre');
  });

  it('collapses symbols and trims hyphens', () => {
    expect(slugify('  ¡Flores amarillas!  ')).toBe('flores-amarillas');
  });

  it('returns an empty string when nothing usable is left', () => {
    expect(slugify('***')).toBe('');
  });
});
