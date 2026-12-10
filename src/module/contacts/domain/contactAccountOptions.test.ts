import { describe, expect, it } from 'vitest';
import {
  buildAccountSelectData,
  buildGroupOptions,
  buildPaymentTermOptions,
  flattenContactAccountOptions,
  groupAccountOptions,
  resolveContactGroupIds,
} from './contactAccountOptions';

describe('contactAccountOptions', () => {
  const general = groupAccountOptions(
    [
      { id: 'a1', label: '1 · Kas', category: 'Aset', categoryID: 'KB' },
      { id: 'a1', label: 'dup', category: 'Aset', categoryID: 'AR' },
      { id: 'a2', label: 'Hutang', category: 'Liabilitas', categoryID: 'AP' },
      { id: 'a3', label: 'Lain', category: '', categoryID: 'AR' },
      { id: '', label: 'no id', category: 'Aset', categoryID: 'AR' },
    ],
    'Akun Lainnya'
  );

  it('groups the general chart by category without duplicate ids', () => {
    expect(general).toEqual([
      { group: 'Aset', items: [{ value: 'a1', label: '1 · Kas', categoryID: 'KB' }] },
      { group: 'Liabilitas', items: [{ value: 'a2', label: 'Hutang', categoryID: 'AP' }] },
      { group: 'Akun Lainnya', items: [{ value: 'a3', label: 'Lain', categoryID: 'AR' }] },
    ]);
  });

  it('puts recommended accounts first and removes them from the general groups', () => {
    const data = buildAccountSelectData(
      [{ id: 'a1', accountNumber: '1', name: 'Kas', category: 'AR' }],
      general,
      'Rekomendasi',
      'AR'
    );
    expect(data.map((g) => g.group)).toEqual(['Rekomendasi', 'Akun Lainnya']);
    expect(data[0].items).toEqual([{ value: 'a1', label: '1 - Kas' }]);
  });

  it('falls back to the general chart when nothing is recommended', () => {
    expect(buildAccountSelectData([], general, 'Rekomendasi', 'AR')).toEqual([
      { group: 'Akun Lainnya', items: [{ value: 'a3', label: 'Lain', categoryID: 'AR' }] },
    ]);
  });

  it('keeps an ineligible saved mapping visible but disabled', () => {
    const data = buildAccountSelectData([], general, 'Rekomendasi', 'AR', 'a2');
    expect(data.flatMap((group) => group.items)).toContainEqual({
      value: 'a2',
      label: 'Hutang',
      categoryID: 'AP',
      disabled: true,
    });
  });

  it('flattens postable child accounts and inherits parent category IDs', () => {
    expect(
      flattenContactAccountOptions(
        [
          {
            id: 'parent',
            name: 'Kas & Bank',
            category: { name: 'Kas & Bank', categoryID: 'KB' },
            isHead: true,
            subAccount: [
              { id: 'child', accountNumber: '1-1001', name: 'Kas Kecil', isPostable: true },
              { id: 'archived', name: 'Akun Arsip', isArchived: true },
            ],
          },
        ],
        'Lainnya'
      )
    ).toEqual([
      {
        id: 'child',
        accountNumber: '1-1001',
        name: 'Kas Kecil',
        label: '1-1001 · Kas Kecil',
        category: 'Kas & Bank',
        categoryID: 'KB',
      },
    ]);
  });

  it('deduplicates group names and payment term days', () => {
    expect(
      buildGroupOptions([
        { id: '1', name: 'VIP' },
        { id: '2', name: 'VIP' },
        { id: '3', name: '' },
      ])
    ).toEqual([
      { value: '1', label: 'VIP' },
      { value: '2', label: 'VIP' },
    ]);

    expect(
      buildPaymentTermOptions(
        [
          { id: 'a', name: 'COD', days: 0, isDefault: true },
          { id: 'b', name: 'Net 15', days: 15, isDefault: false },
          { id: 'c', name: 'Dup', days: 15, isDefault: false },
        ],
        { immediate: 'Langsung Tunai', days: (count) => `${count} hari` }
      )
    ).toEqual([
      { value: '0', label: 'COD (Langsung Tunai)' },
      { value: '15', label: 'Net 15 (15 hari)' },
    ]);
  });

  it('resolves saved group names and selected IDs to ID values', () => {
    const groups = [
      { id: 'g1', name: 'Vendor' },
      { id: 'g2', name: 'VIP' },
    ];
    expect(resolveContactGroupIds(['Vendor', 'g2'], groups)).toEqual(['g1', 'g2']);
    expect(resolveContactGroupIds(['Missing'], groups)).toEqual(['']);
  });
});
