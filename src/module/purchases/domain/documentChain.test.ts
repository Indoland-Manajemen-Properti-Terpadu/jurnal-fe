import { describe, expect, it } from 'vitest';
import { chainSteps, flowSteps, type DocumentChain } from '@/module/purchases/domain/documentChain';

const empty: DocumentChain = {
  purchaseRequests: [],
  purchaseOrders: [],
  goodsReceipts: [],
  purchaseBills: [],
  paymentRequests: [],
  purchasePayments: [],
  purchaseReturns: [],
};
const doc = (id: string, status = 'POSTED', kind?: string) => ({ id, number: id, status, kind });
const kinds = (chain: DocumentChain) => chainSteps(chain).map((step) => step.kind);

describe('chainSteps', () => {
  it('lists the steps of the flow so a step still ahead is visible, and the first open one is next', () => {
    const steps = chainSteps(empty);
    expect(steps.map((step) => step.kind)).toEqual([
      'request',
      'procurement',
      'order',
      'receipt',
      'bill',
      'settlement',
      'voucher',
    ]);
    expect(steps[0].state).toBe('next');
    expect(steps.slice(1).every((step) => step.state === 'todo')).toBe(true);
  });

  it('does not mark the order or later stages complete after skipped request stages', () => {
    const steps = chainSteps({ ...empty, purchaseOrders: [doc('po1', 'SENT')] });
    expect(steps.find((step) => step.kind === 'request')?.state).toBe('skipped');
    expect(steps.find((step) => step.kind === 'procurement')?.state).toBe('skipped');
    expect(steps.find((step) => step.kind === 'order')?.state).toBe('next');
    expect(steps.slice(3).every((step) => step.state !== 'done')).toBe(true);
  });

  it('does not count a cancelled request as a completed starting step', () => {
    const steps = chainSteps({
      ...empty,
      purchaseRequests: [doc('pr1', 'CANCELLED')],
      purchaseOrders: [doc('po1', 'SENT')],
    });
    expect(steps.find((step) => step.kind === 'request')?.state).toBe('skipped');
    expect(steps.find((step) => step.kind === 'procurement')?.state).toBe('skipped');
  });

  it('shows the advance between order and receipt only when a DP request exists, and splits settlements off', () => {
    const chain = {
      ...empty,
      purchaseOrders: [doc('po1', 'SENT')],
      paymentRequests: [doc('dp1', 'APPROVED', 'DP'), doc('pp1', 'APPROVED', 'SETTLEMENT')],
    };
    expect(kinds(chain)).toEqual([
      'request',
      'procurement',
      'order',
      'advance',
      'receipt',
      'bill',
      'settlement',
      'voucher',
    ]);
    const steps = chainSteps(chain, { type: 'paymentRequest', id: 'dp1' });
    expect(steps.find((step) => step.kind === 'advance')?.current).toBe(true);
    expect(steps.find((step) => step.kind === 'settlement')?.current).toBe(false);
  });

  it('does not count a voided or cancelled document as done', () => {
    const steps = chainSteps({ ...empty, purchaseBills: [doc('b1', 'VOID')] });
    expect(steps.find((step) => step.kind === 'bill')?.state).not.toBe('done');
  });

  it('does not mark a later receipt, bill, or payment complete while the request is still missing', () => {
    const steps = chainSteps({
      ...empty,
      goodsReceipts: [doc('receipt', 'POSTED')],
      purchaseBills: [doc('bill', 'PAID')],
      paymentRequests: [doc('payment-request', 'PAID', 'SETTLEMENT')],
      purchasePayments: [doc('payment', 'PAID')],
    });

    expect(steps[0].state).toBe('next');
    expect(steps.slice(1).every((step) => step.state !== 'done')).toBe(true);
  });

  it('links each document to its own page and shows returns only once one exists', () => {
    expect(kinds(empty)).not.toContain('return');
    const steps = chainSteps(
      { ...empty, purchaseReturns: [doc('rb1')] },
      { type: 'purchaseReturn', id: 'rb1' }
    );
    const ret = steps.find((step) => step.kind === 'return');
    expect(ret?.documents[0].to).toBe('/purchases/returns/rb1');
    expect(ret?.current).toBe(true);
  });
});

describe('chainSteps, the procurement step', () => {
  const request = (status: string, procurement?: { routeLabel: string; statusLabel: string }) => ({
    ...doc('pr1', status),
    ...(procurement ? { procurement } : {}),
  });
  const step = (chain: DocumentChain) =>
    chainSteps(chain).find((candidate) => candidate.kind === 'procurement');

  it('names the route and status once the route is chosen, so it does not read "not made"', () => {
    const chain = {
      ...empty,
      purchaseRequests: [request('IN_PROCUREMENT', { routeLabel: 'Bidding', statusLabel: 'Draf' })],
    };
    expect(step(chain)).toMatchObject({ note: 'Bidding · Draf', state: 'next' });
  });

  it('has no note while no route is chosen', () => {
    const chain = { ...empty, purchaseRequests: [request('VERIFIED')] };
    expect(step(chain)?.note).toBeUndefined();
  });

  it('keeps the note when the orders exist and the step is done', () => {
    const chain = {
      ...empty,
      purchaseRequests: [
        request('COMPLETED', { routeLabel: 'Vendor tunggal', statusLabel: 'Disetujui' }),
      ],
      purchaseOrders: [doc('po1', 'SENT')],
    };
    expect(step(chain)).toMatchObject({ note: 'Vendor tunggal · Disetujui', state: 'done' });
  });

  it('takes the procurement of the request that still counts, not a cancelled one', () => {
    const chain = {
      ...empty,
      purchaseRequests: [
        request('CANCELLED', { routeLabel: 'Bidding', statusLabel: 'Draf' }),
        request('IN_PROCUREMENT', { routeLabel: 'Vendor tunggal', statusLabel: 'Diajukan' }),
      ],
    };
    expect(step(chain)?.note).toBe('Vendor tunggal · Diajukan');
  });
});

describe('chainSteps, purchase completion', () => {
  const flow = (status: string, completed: boolean, statusLabel: string) => ({
    ...empty,
    purchaseOrders: [doc('po1', status)],
    flow: [
      { type: 'order', label: 'Pesanan (PO / SPK)', purchaseOrderId: 'po1' },
      {
        type: 'retention',
        label: 'Pelepasan retensi',
        purchaseOrderId: 'po1',
        purchaseBills: [doc('retention-bill', 'PAID')],
      },
      {
        type: 'completion',
        label: 'Pembelian selesai',
        purchaseOrderId: 'po1',
        completed,
        status,
        statusLabel,
      },
    ],
  });

  it('keeps completion last and shows Lunas only for completed orders', () => {
    const steps = chainSteps(flow('COMPLETED', true, 'Lunas'), {
      type: 'purchaseOrder',
      id: 'po1',
    });
    expect(steps.at(-1)).toMatchObject({ kind: 'completion', state: 'done', note: undefined });
    expect(steps.at(-2)?.kind).toBe('retention');
  });

  it('keeps the maintenance stage open with its status label', () => {
    const steps = chainSteps(flow('MAINTENANCE', false, 'Masa pemeliharaan'), {
      type: 'purchaseOrder',
      id: 'po1',
    });
    expect(steps.at(-1)).toMatchObject({
      kind: 'completion',
      state: 'todo',
      note: 'Masa pemeliharaan',
    });
  });

  it.each(['CLOSED', 'CANCELLED', 'REJECTED'])('omits completion for %s', (status) => {
    expect(chainSteps(flow(status, false, status)).map((step) => step.kind)).not.toContain(
      'completion'
    );
  });
});

describe('flowSteps, payment-stage completion', () => {
  const paidFlow: DocumentChain = {
    ...empty,
    purchaseRequests: [doc('request', 'COMPLETED')],
    purchaseOrders: [doc('order', 'COMPLETED')],
    flow: [
      {
        type: 'request',
        label: 'Permintaan Pembelian',
        purchaseRequests: [doc('request', 'COMPLETED')],
      },
      {
        type: 'procurement',
        label: 'Pengadaan',
        purchaseRequests: [
          {
            ...doc('request', 'COMPLETED'),
            procurement: { routeLabel: 'Vendor tunggal', statusLabel: 'Disetujui' },
          },
        ],
      },
      {
        type: 'order',
        label: 'Pesanan (PO / SPK)',
        purchaseOrderId: 'order',
        purchaseOrders: [doc('order', 'COMPLETED')],
      },
      {
        type: 'advance',
        label: 'Uang muka',
        purchaseBills: [doc('advance-bill', 'PAID')],
        paymentRequests: [doc('advance-request-1', 'PAID'), doc('advance-request-2', 'PAID')],
        purchasePayments: [doc('advance-payment-1', 'PAID'), doc('advance-payment-2', 'PAID')],
      },
      {
        type: 'receipt',
        label: 'Penerimaan jasa (BAPP)',
        goodsReceipts: [doc('receipt', 'POSTED')],
      },
      {
        type: 'retention',
        label: 'Pelepasan retensi',
        purchaseBills: [doc('retention-bill', 'PAID')],
        paymentRequests: [doc('retention-request', 'PAID')],
        purchasePayments: [doc('retention-payment', 'PAID')],
      },
      {
        type: 'completion',
        label: 'Pembelian selesai',
        completed: true,
        status: 'COMPLETED',
        statusLabel: 'Lunas',
      },
    ],
  };

  const states = (
    chain: DocumentChain,
    current: { type: 'purchaseRequest' | 'purchasePayment'; id: string }
  ) => flowSteps(chain, current).map(({ kind, state }) => ({ kind, state }));

  it('shows consecutive purchase bills as one stage with every invoice linked', () => {
    const orderFlow: DocumentChain = {
      ...empty,
      purchaseOrders: [doc('order', 'SENT')],
      purchaseBills: [doc('bill-1', 'VOID'), doc('bill-2', 'POSTED')],
      flow: [
        {
          type: 'order',
          label: 'Pesanan (PO / SPK)',
          purchaseOrderId: 'order',
          purchaseOrders: [doc('order', 'SENT')],
        },
        {
          type: 'bill',
          label: 'Faktur pembelian',
          purchaseBills: [doc('bill-1', 'VOID')],
        },
        {
          type: 'bill',
          label: 'Faktur pembelian',
          purchaseBills: [doc('bill-2', 'POSTED')],
        },
      ],
    };

    const steps = flowSteps(orderFlow, { type: 'purchaseOrder', id: 'order' });
    const bill = steps.find((step) => step.kind === 'bill');

    expect(steps.map((step) => step.kind)).toEqual(['order', 'bill']);
    expect(bill?.documents.map((document) => document.id)).toEqual(['bill-1', 'bill-2']);
  });

  it('inserts the receipt stage for orders that require a receipt when the service omits it', () => {
    const orderFlow: DocumentChain = {
      ...empty,
      purchaseOrders: [doc('order', 'SENT')],
      flow: [
        {
          type: 'order',
          label: 'Pesanan (PO / SPK)',
          purchaseOrderId: 'order',
          purchaseOrders: [doc('order', 'SENT')],
        },
        { type: 'bill', label: 'Faktur pembelian', purchaseBills: [doc('bill-1', 'DRAFT')] },
      ],
    };

    expect(
      flowSteps(orderFlow, { type: 'purchaseOrder', id: 'order' }, { withReceipt: true }).map(
        (step) => step.kind
      )
    ).toEqual(['order', 'receipt', 'bill']);
    expect(flowSteps(orderFlow).map((step) => step.kind)).toEqual(['order', 'bill']);
  });

  it('keeps paid advance and retention complete regardless of which linked page is open', () => {
    const requestSteps = flowSteps(paidFlow, { type: 'purchaseRequest', id: 'request' });
    const voucherSteps = flowSteps(paidFlow, { type: 'purchasePayment', id: 'retention-payment' });

    expect(states(paidFlow, { type: 'purchaseRequest', id: 'request' })).toEqual(
      states(paidFlow, { type: 'purchasePayment', id: 'retention-payment' })
    );
    expect(requestSteps.find((step) => step.kind === 'advance')?.state).toBe('done');
    expect(requestSteps.find((step) => step.kind === 'retention')?.state).toBe('done');
    expect(requestSteps.every((step) => step.state === 'done')).toBe(true);
    expect(requestSteps.find((step) => step.kind === 'request')?.current).toBe(true);
    expect(voucherSteps.find((step) => step.kind === 'retention')?.current).toBe(true);
  });

  it('keeps the first unpaid stage next without completing it from the open voucher route', () => {
    const pendingFlow: DocumentChain = {
      ...paidFlow,
      flow: paidFlow.flow?.map((stage) =>
        stage.type === 'retention'
          ? { ...stage, purchasePayments: [doc('retention-payment', 'DRAFT')] }
          : stage.type === 'completion'
            ? {
                ...stage,
                completed: false,
                status: 'MAINTENANCE',
                statusLabel: 'Masa pemeliharaan',
              }
            : stage
      ),
    };

    const requestStates = states(pendingFlow, { type: 'purchaseRequest', id: 'request' });
    const voucherSteps = flowSteps(pendingFlow, {
      type: 'purchasePayment',
      id: 'retention-payment',
    });

    expect(requestStates).toEqual(
      states(pendingFlow, { type: 'purchasePayment', id: 'retention-payment' })
    );
    expect(voucherSteps.find((step) => step.kind === 'retention')?.state).toBe('next');
    expect(voucherSteps.find((step) => step.kind === 'completion')?.state).toBe('todo');
    expect(voucherSteps.find((step) => step.kind === 'retention')?.current).toBe(true);
  });

  it('does not complete later stages when an earlier payment stage is still open', () => {
    const inconsistentFlow: DocumentChain = {
      ...paidFlow,
      flow: paidFlow.flow?.map((stage) =>
        stage.type === 'advance'
          ? { ...stage, purchaseBills: [doc('advance-bill', 'DRAFT')] }
          : stage
      ),
    };
    const steps = flowSteps(inconsistentFlow, {
      type: 'purchasePayment',
      id: 'retention-payment',
    });
    const advanceIndex = steps.findIndex((step) => step.kind === 'advance');

    expect(steps[advanceIndex].state).toBe('next');
    expect(steps.slice(advanceIndex + 1).every((step) => step.state !== 'done')).toBe(true);
    expect(steps.find((step) => step.kind === 'completion')).toMatchObject({
      state: 'todo',
      completed: true,
    });
  });

  it('does not complete any stage after a skipped stage', () => {
    const skippedFlow: DocumentChain = {
      ...empty,
      flow: [
        {
          type: 'request',
          label: 'Permintaan Pembelian',
          purchaseRequests: [doc('request', 'COMPLETED')],
        },
        {
          type: 'procurement',
          label: 'Pengadaan',
          purchaseRequests: [doc('request', 'VERIFIED')],
        },
        {
          type: 'advance',
          label: 'Uang muka',
          purchaseBills: [doc('advance-bill', 'PAID')],
        },
        {
          type: 'completion',
          label: 'Pembelian selesai',
          completed: true,
          statusLabel: 'Lunas',
        },
      ],
    };
    const steps = flowSteps(skippedFlow);
    const skippedIndex = steps.findIndex((step) => step.state === 'skipped');

    expect(skippedIndex).toBeGreaterThanOrEqual(0);
    expect(steps[skippedIndex].kind).toBe('procurement');
    expect(steps.slice(skippedIndex + 1).every((step) => step.state !== 'done')).toBe(true);
    expect(steps.find((step) => step.kind === 'advance')?.state).toBe('next');
    expect(steps.find((step) => step.kind === 'completion')).toMatchObject({
      state: 'todo',
      completed: true,
    });
  });
});
