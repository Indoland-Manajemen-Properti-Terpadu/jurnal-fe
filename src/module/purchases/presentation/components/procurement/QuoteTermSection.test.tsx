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
  defaultMaintenanceDuration: null,
  defaultMaintenanceUnit: 'month',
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

    const summary = screen.getByText(/Pelunasan sekaligus/);
    expect(summary).not.toHaveTextContent(/Uang muka 20%/);
    expect(screen.getByLabelText('Uang muka')).toHaveValue('20 %');
  });

  it('shows zero retention defaults for a single-billing term', () => {
    const retentionTerm: PaymentTermOption = {
      ...term,
      id: 'term-retention',
      name: 'Sekali tagih + retensi',
      hasRetention: true,
      defaultRetentionPercent: 0,
      defaultMaintenanceDuration: 0,
      defaultMaintenanceUnit: 'day',
    };
    const values = withTermDefaults(emptyQuoteForm([]), retentionTerm);

    render(
      <QuoteTermSection
        values={values}
        errors={{ fields: {}, lines: {} }}
        showErrors={false}
        terms={[retentionTerm]}
        onReplace={vi.fn()}
        onChange={vi.fn()}
      />
    );

    expect(screen.getByLabelText('Retensi')).toHaveValue('0 %');
    expect(screen.getByLabelText('Masa pemeliharaan')).toHaveValue('0');
    expect(screen.getByText('Hari')).toBeInTheDocument();
  });
});
