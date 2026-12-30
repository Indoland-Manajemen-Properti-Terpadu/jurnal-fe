import type { ProductTag } from './product';

export const MAX_TAG_LENGTH = 40;

/** The service splits nothing for us and refuses blank, long or comma names. */
export const isValidTagName = (name: string): boolean => {
  const trimmed = name.trim();
  return trimmed.length > 0 && trimmed.length <= MAX_TAG_LENGTH && !trimmed.includes(',');
};

/**
 * The names to save: split on commas, trimmed, valid ones only, one per name regardless of case.
 * A name that already exists keeps its saved spelling.
 */
export const cleanTagNames = (values: string[], known: ProductTag[] = []): string[] => {
  const spelling = new Map(known.map((tag) => [tag.name.trim().toLocaleLowerCase(), tag.name]));
  const names = new Map<string, string>();
  values
    .flatMap((value) => value.split(','))
    .filter(isValidTagName)
    .forEach((value) => {
      const name = value.trim();
      const key = name.toLocaleLowerCase();
      if (!names.has(key)) names.set(key, spelling.get(key) ?? name);
    });
  return [...names.values()];
};
