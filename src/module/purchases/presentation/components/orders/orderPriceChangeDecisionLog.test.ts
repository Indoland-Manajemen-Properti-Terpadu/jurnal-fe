import type { PriceChangeRequest } from '@/module/purchases/domain/purchasePriceChanges';
import { orderPriceChangeDecisionLog } from './orderPriceChangeDecisionLog';

const request = {
  id: 'price-1',
  status: 'REJECTED',
  plan: [{ name: 'Chief Finance' }],
  entries: [
    {
      level: 0,
      roleId: 'FINANCE',
      roleName: 'Chief Finance',
      byId: 'user-1',
      at: '2026-12-02T02:00:00.000Z',
      note: 'Sesuai',
    },
  ],
  rejectedAt: '2026-12-02T03:00:00.000Z',
  rejectionReason: 'Perlu revisi',
} as PriceChangeRequest;

it('moves price change decisions into the chronological log without duplicating existing events', () => {
  const existing = {
    id: 'existing',
    action: 'APPROVE',
    label: 'Disetujui',
    step: 1,
    totalSteps: 1,
    stageLabel: 'Perubahan harga',
    roleName: 'Chief Finance',
    byName: '',
    at: '2026-12-02T02:00:00.000Z',
    note: 'Sesuai',
    text: '',
  };
  const result = orderPriceChangeDecisionLog([existing], [request], {
    approved: 'Disetujui',
    rejected: 'Ditolak',
    stage: 'Perubahan harga',
  });

  expect(result).toHaveLength(2);
  expect(result[0]).toBe(existing);
  expect(result[1]).toMatchObject({ action: 'REJECT', note: 'Perlu revisi' });
});
