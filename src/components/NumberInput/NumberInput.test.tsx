import { useState } from 'react';
import type { NumberInputProps } from '@mantine/core';
import { render, screen, userEvent } from '@test-utils';
import { NumberInput } from './NumberInput';

const ID = { thousandSeparator: '.', decimalSeparator: ',' };
const EN = { thousandSeparator: ',', decimalSeparator: '.' };

/** Keeps only numbers, like most forms do. */
const Field = (props: NumberInputProps) => {
  const [value, setValue] = useState<number | ''>('');
  return (
    <>
      <NumberInput
        decimalScale={2}
        {...props}
        value={value}
        onChange={(next) => setValue(typeof next === 'number' ? next : '')}
      />
      <output>{String(value)}</output>
    </>
  );
};

describe('NumberInput', () => {
  it.each([
    ['Indonesian thousands', ID, '10.000', '10.000', '10000'],
    [
      'Indonesian thousands without decimals',
      { ...ID, decimalScale: 0 },
      '10.000',
      '10.000',
      '10000',
    ],
    ['Indonesian decimals', ID, '2,5', '2,5', '2.5'],
    ['Indonesian decimals under one', ID, '0,5', '0,5', '0.5'],
    ['a zero inside the decimals', ID, '1,05', '1,05', '1.05'],
    ['Indonesian thousands and decimals', ID, '1.234,56', '1.234,56', '1234.56'],
    ['a corrected decimal', ID, '2,5{Backspace}7', '2,7', '2.7'],
    ['a negative decimal', ID, '-0,5', '-0,5', '-0.5'],
    ['English thousands', EN, '10,000', '10,000', '10000'],
    ['English decimals', EN, '2.5', '2.5', '2.5'],
    ['a dot when there are no thousands', { decimalSeparator: ',' }, '2.5', '2,5', '2.5'],
    ['a comma when there are no thousands', {}, '2,5', '2,5', '2.5'],
  ])('reads %s as typed', async (_, format, keys, shown, value) => {
    render(<Field {...format} />);

    await userEvent.type(screen.getByRole('textbox'), keys);

    expect(screen.getByRole('textbox')).toHaveValue(shown);
    expect(screen.getByRole('status')).toHaveTextContent(value);

    await userEvent.tab();
    expect(screen.getByRole('status')).toHaveTextContent(value);
  });

  it.each([
    ['10.000', '10000'],
    ['1.234,56', '1234.56'],
  ])('reads a pasted %s', async (text, value) => {
    render(<Field {...ID} />);

    await userEvent.click(screen.getByRole('textbox'));
    await userEvent.paste(text);

    expect(screen.getByRole('status')).toHaveTextContent(value);
  });

  it.each([
    ['decimalScale 0', { ...ID, decimalScale: 0 }, '10.000,50', '10.000', '10000'],
    ['allowDecimal false', { allowDecimal: false }, '2,5', '2', '2'],
  ])('keeps whole numbers whole with %s', async (_, format, keys, shown, value) => {
    render(<Field {...format} />);

    await userEvent.type(screen.getByRole('textbox'), keys);
    await userEvent.tab();

    expect(screen.getByRole('textbox')).toHaveValue(shown);
    expect(screen.getByRole('status')).toHaveTextContent(value);
  });

  it.each(['-', '-0', '2,', ',', '-5'])('never gives the form text for %s', async (keys) => {
    const onChange = vi.fn();
    render(<NumberInput {...ID} onChange={onChange} />);

    await userEvent.type(screen.getByRole('textbox'), keys);

    for (const [value] of onChange.mock.calls) {
      expect(value === '' || Number.isFinite(value)).toBe(true);
    }
  });

  it('lets a stored amount with cents be edited down to a whole one', async () => {
    const Stored = () => {
      const [value, setValue] = useState<number | string>(10000.55);
      return <NumberInput {...ID} decimalScale={0} value={value} onChange={setValue} />;
    };
    render(<Stored />);
    const field = screen.getByRole('textbox');
    expect(field).toHaveValue('10.000,55');

    await userEvent.type(field, '{Backspace}{Backspace}');
    await userEvent.tab();
    expect(field).toHaveValue('10.000');
  });

  it('stays empty after clearing while the form keeps 0, and shows the 0 on leaving', async () => {
    const ZeroField = () => {
      const [value, setValue] = useState(5);
      return <NumberInput {...ID} value={value} onChange={(next) => setValue(Number(next) || 0)} />;
    };
    render(<ZeroField />);
    const field = screen.getByRole('textbox');

    await userEvent.clear(field);
    expect(field).toHaveValue('');
    await userEvent.type(field, '10.000');
    expect(field).toHaveValue('10.000');

    await userEvent.clear(field);
    await userEvent.tab();
    expect(field).toHaveValue('0');
  });

  it('shows a value set from outside after typing', () => {
    const { rerender } = render(<NumberInput {...ID} value={1500} />);
    expect(screen.getByRole('textbox')).toHaveValue('1.500');

    rerender(<NumberInput {...ID} value={2000} />);
    expect(screen.getByRole('textbox')).toHaveValue('2.000');
  });
});
