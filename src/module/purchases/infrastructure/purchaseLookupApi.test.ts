import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as purchaseLookups from './purchaseLookupApi';
import {
  createTag,
  listDepartments,
  listPaymentTerms,
  listUnits,
  listWarehouses,
} from './purchaseLookupApi';

const http = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('@/lib/http/apiClient', () => ({ default: http }));

beforeEach(() => {
  vi.clearAllMocks();
});

describe('createTag', () => {
  it('creates a transaction tag and returns its id for immediate selection', async () => {
    http.post.mockResolvedValue({ data: { data: { id: 'tag-1' } } });

    expect(await createTag('Operasional')).toBe('tag-1');
    expect(http.post).toHaveBeenCalledWith(
      '/v1/tags',
      { name: 'Operasional' },
      { timeout: expect.any(Number) }
    );
  });
});

describe('listDepartments', () => {
  it('asks only for active departments, up to the service limit', async () => {
    http.get.mockResolvedValue({
      data: { data: { results: [{ id: 'd1', name: 'Engineering', code: '' }] } },
    });

    const departments = await listDepartments();

    expect(http.get).toHaveBeenCalledWith('/v1/departments', {
      params: { isActive: true, limit: 200 },
      timeout: expect.any(Number),
    });
    expect(departments).toEqual([{ id: 'd1', name: 'Engineering' }]);
  });
});

describe('listUnits', () => {
  it('stays within the 100 units per page the service allows', async () => {
    http.get.mockResolvedValue({ data: { data: { data: [{ id: 'u1', name: 'Bulan' }] } } });

    const units = await listUnits();

    expect(http.get).toHaveBeenCalledWith('/v1/units', {
      params: { limit: 100 },
      timeout: expect.any(Number),
    });
    expect(units).toEqual([{ id: 'u1', name: 'Bulan' }]);
  });
});

describe('listPaymentTerms', () => {
  const row = { id: 't1', name: 'Net 30', summary: { dueLabel: 'Jatuh tempo 30 hari' } };

  it('asks only for the terms of one kind when told', async () => {
    http.get.mockResolvedValue({ data: { data: [row] } });

    const terms = await listPaymentTerms('service');

    expect(http.get).toHaveBeenCalledWith('/v1/payment-terms/options', {
      params: { appliesTo: 'service' },
      timeout: expect.any(Number),
    });
    expect(terms[0]).toMatchObject({ id: 't1', name: 'Net 30', dueLabel: 'Jatuh tempo 30 hari' });
  });

  it('sends no kind to get every active term', async () => {
    http.get.mockResolvedValue({ data: { data: [row] } });

    await listPaymentTerms();

    expect(http.get).toHaveBeenCalledWith('/v1/payment-terms/options', {
      params: {},
      timeout: expect.any(Number),
    });
  });

  it('reads the duration/unit pair and treats legacy months as months', async () => {
    http.get.mockResolvedValue({
      data: {
        data: [
          {
            ...row,
            hasRetention: true,
            defaultMaintenanceDuration: 0,
            defaultMaintenanceUnit: 'day',
          },
          { ...row, id: 't2', hasRetention: true, defaultMaintenanceMonths: 6 },
        ],
      },
    });

    const terms = await listPaymentTerms('service');

    expect(terms[0]).toMatchObject({
      defaultMaintenanceDuration: 0,
      defaultMaintenanceUnit: 'day',
    });
    expect(terms[1]).toMatchObject({
      defaultMaintenanceDuration: 6,
      defaultMaintenanceUnit: 'month',
    });
  });
});

describe('listPaymentRequestFundingOptions', () => {
  it('requests accounts for the current amount and maps their balance state', async () => {
    http.get.mockResolvedValue({
      data: {
        data: {
          precision: 2,
          accounts: [
            {
              account: { id: 'bank-1', name: 'BCA Kuningan', accountNumber: '1234567890' },
              balance: 2_000_000,
              needed: 3_000_000,
              shortage: 1_000_000,
              sufficient: false,
            },
          ],
        },
      },
    });

    const options = await purchaseLookups.listPaymentRequestFundingOptions(3_000_000);

    expect(http.get).toHaveBeenCalledWith('/v1/purchase-payment-requests/funding-options', {
      params: { amount: 3_000_000 },
      timeout: expect.any(Number),
    });
    expect(options).toMatchObject({
      precision: 2,
      accounts: [
        {
          account: { id: 'bank-1', name: 'BCA Kuningan', accountNumber: '1234567890' },
          balance: 2_000_000,
          needed: 3_000_000,
          shortage: 1_000_000,
          sufficient: false,
        },
      ],
    });
  });
});

describe('listWarehouses', () => {
  it('keeps which warehouse is the main one', async () => {
    http.get.mockResolvedValue({
      data: {
        data: [
          { id: 'w1', code: 'GDG-001', name: 'Gudang lt 10', isDefault: true },
          { id: 'w2', name: 'Gudang Cadangan' },
        ],
      },
    });

    const warehouses = await listWarehouses();

    expect(http.get).toHaveBeenCalledWith('/v1/warehouses/options', expect.anything());
    expect(warehouses).toEqual([
      { id: 'w1', code: 'GDG-001', name: 'Gudang lt 10', isDefault: true },
      { id: 'w2', name: 'Gudang Cadangan', isDefault: false },
    ]);
  });
});
