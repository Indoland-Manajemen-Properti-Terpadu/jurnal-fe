import { describe, expect, it } from 'vitest';
import { inventoryNeedActionCategory, inventoryNeedActionWaitingDays } from './needActionCategory';

const NOW = Date.parse('2026-12-09T12:00:00.000Z');

describe('inventory need-action categories', () => {
  it('puts actions waiting more than seven days under long-running', () => {
    const action = { waitingSince: '2026-12-01T11:59:59.000Z' };

    expect(inventoryNeedActionCategory(action, NOW)).toBe('longRunning');
    expect(inventoryNeedActionWaitingDays(action, NOW)).toBe(8);
  });

  it('keeps actions waiting seven days or less under new', () => {
    expect(inventoryNeedActionCategory({ waitingSince: '2026-12-02T12:00:00.000Z' }, NOW)).toBe(
      'new'
    );
    expect(inventoryNeedActionCategory({}, NOW)).toBe('new');
    expect(inventoryNeedActionWaitingDays({}, NOW)).toBeNull();
  });

  it('places overdue tasks in their own category', () => {
    expect(inventoryNeedActionCategory({ overdue: true }, NOW)).toBe('overdue');
  });
});
