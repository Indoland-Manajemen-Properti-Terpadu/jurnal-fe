import { mapBalanceSheetResponse } from './balanceSheetMapper';

const params = { startDate: '2026-01-01', endDate: '2026-01-31' };
const item = (balance: unknown, extra: object = {}) => ({ accountName: 'Kas', balance, ...extra });

describe('mapBalanceSheetResponse', () => {
  it('reads string amounts with parseFloat and unusable values as 0', () => {
    const result = mapBalanceSheetResponse(
      { data: { assets: { currentAssets: [item('1500.50'), item('abc'), item(undefined)] } } },
      params
    );

    expect(result.assets.currentAssets.map((account) => account.balance)).toEqual([1500.5, 0, 0]);
    expect(result.assets.totalCurrentAssets).toBe(1500.5);
  });

  it('keeps a server section total of 0 when it is explicitly provided', () => {
    const result = mapBalanceSheetResponse(
      { data: { assets: { currentAssets: [item(200), item(300)], totalCurrentAssets: 0 } } },
      params
    );

    expect(result.assets.totalCurrentAssets).toBe(0);
  });

  it('keeps a non-zero server section total even when the items sum differently', () => {
    const result = mapBalanceSheetResponse(
      { data: { assets: { currentAssets: [item(200)], totalCurrentAssets: 999 } } },
      params
    );

    expect(result.assets.totalCurrentAssets).toBe(999);
  });

  it('keeps a server grand total of 0 because only null or undefined falls back', () => {
    const result = mapBalanceSheetResponse(
      { data: { assets: { currentAssets: [item(500)] }, totalAssets: 0 } },
      params
    );

    expect(result.totalAssets).toBe(0);
  });

  it('uses the backend liabilities and equity total when it is present', () => {
    const result = mapBalanceSheetResponse(
      { data: { totalLiabilities: 12, totalEquity: 18, totalLiabilitiesAndEquity: 30.25 } },
      params
    );
    expect(result.totalLiabilitiesAndEquity).toBe(30.25);
  });

  it('calculates the grand total from sections when the server sends none', () => {
    const result = mapBalanceSheetResponse(
      { data: { assets: { currentAssets: [item(500)], nonCurrentAssets: [item(250)] } } },
      params
    );

    expect(result.totalAssets).toBe(750);
    expect(result.assets.calculatedTotal).toBe(750);
  });

  it('keeps the server grand total in a flat legacy payload', () => {
    const result = mapBalanceSheetResponse(
      { assets: { currentAssets: [item(500)] }, totalAssets: 12 },
      params
    );

    expect(result.totalAssets).toBe(12);
  });

  it('maps the backend profit and overdraft fields used by the balance sheet view', () => {
    const result = mapBalanceSheetResponse(
      {
        data: {
          assets: { currentAssets: [] },
          equity: [
            { accountName: 'Laba Tahun Berjalan', balance: 90, derived: true },
            { accountName: 'Laba Periode Lalu (belum ditutup)', balance: 10, derived: false },
          ],
          currentYearProfit: 90,
          priorYearProfit: 10,
          overdrafts: [{ accountNumber: '1-10001', accountName: 'Bank', balance: 25 }],
        },
      },
      params
    );

    expect(result.currentYearProfit).toBe(90);
    expect(result.priorYearProfit).toBe(10);
    expect(result.equity.map((account) => account.derived)).toEqual([true, false]);
    expect(result.overdrafts).toEqual([
      { accountNumber: '1-10001', accountName: 'Bank', balance: 25 },
    ]);
  });

  it('splits a flat liabilities list by category name', () => {
    const result = mapBalanceSheetResponse(
      {
        data: {
          liabilities: [
            item(100, { categoryName: 'Utang Lancar' }),
            item(40, { categoryName: 'Utang Jangka Panjang' }),
            item(10, { categoryName: null }),
          ],
        },
      },
      params
    );

    expect(result.liabilities.totalCurrentLiabilities).toBe(110);
    expect(result.liabilities.totalNonCurrentLiabilities).toBe(40);
  });

  it('reports balance state from assets against liabilities plus equity', () => {
    const balanced = mapBalanceSheetResponse(
      { data: { assets: { currentAssets: [item(500)] }, equity: [item(500)] } },
      params
    );
    const unbalanced = mapBalanceSheetResponse(
      { data: { assets: { currentAssets: [item(500)] }, equity: [item(400)] } },
      params
    );

    expect(balanced.isBalanced).toBe(true);
    expect(unbalanced.isBalanced).toBe(false);
    expect(unbalanced.discrepancy).toBe(100);
  });

  it('returns an empty, balanced report for an empty payload', () => {
    const result = mapBalanceSheetResponse({}, params);

    expect(result.totalAssets).toBe(0);
    expect(result.isBalanced).toBe(true);
    expect(result.startDate).toBe('2026-01-01');
    expect(result.endDate).toBe('2026-01-31');
  });

  it('keeps nonprofit net assets and dated warnings from PRO-162', () => {
    const result = mapBalanceSheetResponse(
      {
        data: {
          title: 'Laporan Posisi Keuangan',
          entityMode: 'nonprofit',
          precision: 2,
          assets: { currentAssets: [item(605)] },
          equity: [
            { accountName: 'Aset neto tanpa pembatasan', balance: 583 },
            { accountName: 'Aset neto dengan pembatasan', balance: 22 },
          ],
          warnings: [
            {
              accountNumber: '1-99999',
              accountName: 'Contoh akun',
              date: '2026-01-01',
              period: 'comparison',
              balance: 0.25,
              status: 'Periksa akun',
            },
          ],
        },
      },
      params
    );

    expect(result.title).toBe('Laporan Posisi Keuangan');
    expect(result.entityMode).toBe('nonprofit');
    expect(result.sections[2].label).toBe('Aset neto');
    expect(result.totalEquity).toBe(605);
    expect(result.warnings).toEqual([
      {
        accountNumber: '1-99999',
        accountName: 'Contoh akun',
        date: '2026-01-01',
        period: 'comparison',
        balance: 0.25,
        status: 'Periksa akun',
      },
    ]);
  });
});
