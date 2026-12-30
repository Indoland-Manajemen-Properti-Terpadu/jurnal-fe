import { useState } from 'react';
import { render, screen, userEvent } from '@test-utils';
import type { DiscountType } from '@/module/sales/domain/sale';
import { DocStepExtras } from './DocStepExtras';

const Form = ({ type, onValue }: { type: DiscountType; onValue: (value: number) => void }) => {
  const [value, setValue] = useState(0);
  return (
    <DocStepExtras
      ns="salesQuotes"
      discountType={type}
      discountValue={value}
      subtotal={1_000_000}
      errors={{}}
      text={{ terms: '', message: '', memo: '' }}
      onDiscountType={vi.fn()}
      onDiscountValue={(next) => {
        setValue(next);
        onValue(next);
      }}
      onText={vi.fn()}
    />
  );
};

describe('DocStepExtras discount', () => {
  it.each<[DiscountType, string, number]>([
    ['nominal', '10.000', 10000],
    ['nominal', '2,5', 2.5],
    ['percentage', '2,5', 2.5],
    ['percentage', '2.5', 2.5],
  ])('reads a %s of %s as %d', async (type, typed, expected) => {
    const onValue = vi.fn();
    render(<Form type={type} onValue={onValue} />);
    const [field] = screen.getAllByRole('textbox');

    await userEvent.clear(field);
    await userEvent.type(field, typed);

    expect(onValue).toHaveBeenLastCalledWith(expected);
  });
});
