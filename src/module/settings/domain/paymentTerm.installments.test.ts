import {
  DEFAULT_PAYMENT_TERM_FORM,
  toPaymentTermFormValues,
  toPaymentTermPayload,
  validatePaymentTermForm,
  type PaymentTerm,
  type PaymentTermFormValues,
} from './paymentTerm';

const form = (patch: Partial<PaymentTermFormValues> = {}): PaymentTermFormValues => ({
  ...DEFAULT_PAYMENT_TERM_FORM,
  name: 'Net 30',
  ...patch,
});

describe('goods and service installments (PRO-190)', () => {
  const milestone = (patch: Partial<PaymentTermFormValues>) =>
    form({ billingSplit: 'milestone', ...patch });

  it('sends the two numbers apart when the term is for both', () => {
    const payload = toPaymentTermPayload(milestone({ goodsInstallments: 2, installments: 4 }));
    expect(payload.defaultGoodsInstallments).toBe(2);
    expect(payload.defaultInstallments).toBe(4);
  });

  it('writes a goods-only number to both fields, goods documents read the goods one', () => {
    const payload = toPaymentTermPayload(
      milestone({ appliesTo: 'goods', goodsInstallments: 3, installments: '' })
    );
    expect(payload.defaultGoodsInstallments).toBe(3);
    expect(payload.defaultInstallments).toBe(3);
  });

  it('sends no goods number for a service term', () => {
    const payload = toPaymentTermPayload(
      milestone({ appliesTo: 'service', goodsInstallments: 3, installments: 4 })
    );
    expect(payload).not.toHaveProperty('defaultGoodsInstallments');
    expect(payload.defaultInstallments).toBe(4);
  });

  it('fills the goods field from the shared number when none was saved for goods', () => {
    const values = toPaymentTermFormValues({
      billingSplit: 'milestone',
      defaultInstallments: 4,
      defaultGoodsInstallments: null,
    } as PaymentTerm);
    expect(values.goodsInstallments).toBe(4);
  });

  it('keeps goods installments between 2 and 24', () => {
    for (const goodsInstallments of [1, 25, ''] as const) {
      expect(
        validatePaymentTermForm(milestone({ goodsInstallments, installments: 4 })).goodsInstallments
      ).toBe('validation.goodsInstallmentsRange');
    }
  });
});
