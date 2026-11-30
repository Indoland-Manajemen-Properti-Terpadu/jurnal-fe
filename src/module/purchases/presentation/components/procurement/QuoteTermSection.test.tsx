import { render, screen } from '@test-utils';
import { describe, expect, it, vi } from 'vitest';
import type { PaymentTermOption } from '@/module/purchases/domain/purchaseCommon';
import { emptyQuoteForm, withTermDefaults } from '@/module/purchases/domain/quoteForm';
import { QuoteTermSection } from './QuoteTermSection';

const term: PaymentTermOption = {
  id: 'term-1',
  name: 'DP + Pelunasan',
  days: 0,
  advanceType: 'partial',
  billingSplit: 'single',
  hasDueTerm: false,
  hasRetention: false,
  defaultAdvancePercent: 20,
  defaultInstallments: null,
  defaultPeriods: null,
  periodUnit: 'monthly',
  defaultDueDays: null,
  defaultRetentionPercent: null,
  defaultMaintenanceMonths: null,
  paymentLabel: 'DP 20%',
  billingLabel: 'Pelunasan sekaligus',
  dueLabel: '',
  isActive: true,
};

describe('QuoteTermSection', () => {
  it('does not repeat the DP summary when the DP percentage is editable', () => {
    const values = withTermDefaults(emptyQuoteForm([]), term);

    render(
      <QuoteTermSection
        values={values}
        errors={{ fields: {}, lines: {} }}
        showErrors={false}
        terms={[term]}
        onReplace={vi.fn()}
        onChange={vi.fn()}
      />
    );

    expect(screen.getByText('Pelunasan sekaligus')).toBeInTheDocument();
    expect(screen.queryByText(/DP 20%/)).not.toBeInTheDocument();
    expect(screen.queryByText('DP 20%')).not.toBeInTheDocument();
  });
});
