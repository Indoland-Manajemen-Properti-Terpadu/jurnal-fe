import { render, screen, userEvent } from '@test-utils';
import { useForm } from '@mantine/form';
import { describe, expect, it, vi } from 'vitest';
import { toInitialValues } from '@/module/products/domain/productRules';
import { mapProduct } from '@/module/products/infrastructure/productMapper';
import type { ProductFormApi } from '@/module/products/presentation/hooks/useProductForm';
import { PurchasingSection, SalesSection } from './ProductFormSections';

const imported = mapProduct({
  id: 'imported',
  name: 'Impor',
  unit: { id: 'pcs', name: 'pcs' },
  buyingInfo: { isPurchased: true, unitPrice: 7500, unit: { id: 'box', name: 'box' } },
  sellingInfo: { isSold: true, unitPrice: 1000, unit: { id: 'pcs', name: 'pcs' } },
});

const unitProps = {
  unitData: ['pcs', 'box', 'rim'].map((id) => ({ value: id, label: id })),
  unitsLoading: false,
  onCreateUnit: vi.fn(),
};

function Harness() {
  const form = useForm({ initialValues: toInitialValues(imported) });
  const api = form as unknown as ProductFormApi;
  return (
    <>
      <SalesSection
        form={api}
        taxData={[]}
        salesAccountData={[]}
        receivableAccountData={[]}
        {...unitProps}
      />
      <PurchasingSection form={api} accountData={[]} taxData={[]} {...unitProps} />
    </>
  );
}

const unit = (name: string) => screen.getByRole('textbox', { name });

describe('product form units', () => {
  it('shows the sales and purchase unit each on their own', () => {
    render(<Harness />);

    expect(unit('Satuan jual')).toHaveValue('pcs');
    expect(unit('Satuan beli')).toHaveValue('box');
  });

  it('changes the purchase unit without touching the sales unit', async () => {
    render(<Harness />);

    await userEvent.click(unit('Satuan beli'));
    // the purchase list is the second one on the page
    await userEvent.click(screen.getAllByRole('option', { name: 'rim', hidden: true })[1]);

    expect(unit('Satuan beli')).toHaveValue('rim');
    expect(unit('Satuan jual')).toHaveValue('pcs');
  });
});
