import useFilterTransaction from './useFilterTransactionStore';

afterEach(() => useFilterTransaction.getState().resetSelection());

it('rejects an end date before the start date', () => {
  useFilterTransaction.getState().setStartDate('2026-12-10');
  useFilterTransaction.getState().setEndDate('2026-12-09');
  expect(useFilterTransaction.getState().endDate).toBeNull();

  useFilterTransaction.getState().setEndDate('2026-12-10');
  expect(useFilterTransaction.getState().endDate).toBe('2026-12-10');
});

it('clears the end date when the start date moves past it', () => {
  useFilterTransaction.getState().setEndDate('2026-12-10');
  useFilterTransaction.getState().setStartDate('2026-12-11');
  expect(useFilterTransaction.getState()).toMatchObject({
    startDate: '2026-12-11',
    endDate: null,
  });
});
