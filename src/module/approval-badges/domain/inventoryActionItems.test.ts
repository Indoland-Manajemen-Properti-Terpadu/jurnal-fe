import { describe, expect, it } from 'vitest';
import {
  buildOpnameActionItems,
  buildTransferActionItems,
  buildWarehouseStockActionItems,
  type OpnameActionCandidate,
  type TransferActionCandidate,
  type WarehouseStockCandidate,
} from './inventoryActionItems';

const transfer = (overrides: Partial<TransferActionCandidate> = {}): TransferActionCandidate => ({
  id: 't1',
  transactionNumber: 'PDH/2026/12/0001',
  transactionDate: '2026-12-01',
  status: 'PENDING_APPROVAL',
  canDecide: false,
  ...overrides,
});

const opname = (overrides: Partial<OpnameActionCandidate> = {}): OpnameActionCandidate => ({
  id: 'o1',
  number: 'SO/2026/12/0001',
  status: 'pending_approval',
  date: '2026-12-01',
  canDecide: false,
  ...overrides,
});

describe('inventory action item builders', () => {
  it('shows only transfers the current role can decide, unless the user is Super Admin', () => {
    const rows = [
      transfer({ id: 'allowed', canDecide: true }),
      transfer({ id: 'other', transactionNumber: 'PDH/other' }),
      transfer({ id: 'posted', status: 'POSTED', canDecide: true }),
    ];

    expect(buildTransferActionItems(rows, false).map((item) => item.id)).toEqual(['allowed']);
    expect(buildTransferActionItems(rows, true).map((item) => item.id)).toEqual([
      'allowed',
      'other',
    ]);
  });

  it('shows only pending opnames the current role can decide, unless the user is Super Admin', () => {
    const rows = [
      opname({ id: 'allowed', canDecide: true }),
      opname({ id: 'other', number: 'SO/other' }),
      opname({ id: 'counting', status: 'counting', canDecide: true }),
    ];

    expect(buildOpnameActionItems(rows, false).map((item) => item.id)).toEqual(['allowed']);
    expect(buildOpnameActionItems(rows, true).map((item) => item.id)).toEqual(['allowed', 'other']);
  });

  it('counts warehouse/product pairs below their configured minimum, including zero stock', () => {
    const stockByWarehouse = new Map<string, WarehouseStockCandidate[]>([
      [
        'w1',
        [
          { productId: 'empty', name: 'Empty product', quantity: 0, minQty: 5 },
          { productId: 'low', name: 'Low product', quantity: 3, minQty: 10 },
          { productId: 'safe', name: 'Safe product', quantity: 10, minQty: 10 },
          { productId: 'unset', name: 'No minimum', quantity: 0, minQty: 0 },
        ],
      ],
    ]);
    const items = buildWarehouseStockActionItems(
      [{ id: 'w1', code: 'GDG-001', name: 'Utama' }],
      stockByWarehouse
    );

    expect(items.map(({ key, quantity, minQty }) => ({ key, quantity, minQty }))).toEqual([
      { key: 'w1:empty', quantity: 0, minQty: 5 },
      { key: 'w1:low', quantity: 3, minQty: 10 },
    ]);
  });
});
