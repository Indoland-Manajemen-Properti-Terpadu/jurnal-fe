import { forwardRef, useState } from 'react';
import { NumberInput as MantineNumberInput, type NumberInputProps } from '@mantine/core';

type Typed = number | string;

/** What a form gets for the text in the field: a number, or empty when there is no number yet. */
const amountOf = (typed: Typed): number | '' =>
  typed === '' || typed === '-' ? '' : Number(typed) || 0;

/**
 * Mantine's NumberInput for this app. Decimals are written with a comma unless told otherwise.
 * It differs from Mantine's in four ways:
 * - With a `thousandSeparator`, only `decimalSeparator` starts the decimals. Mantine also takes the
 *   thousands character for one, which turned a typed "10.000" into 10.
 * - `onChange` only gives a number or an empty string. Mantine also gives text such as "2." or "-",
 *   which forms dropped ("2,5" became 5) or calculated with (NaN).
 * - The typed text stays on screen while typing, even when the form keeps 0 for an empty field.
 *   Mantine put that "0" back behind the caret, so a "10.000" typed next became 100.000.
 * - A field for whole numbers refuses the digits after the comma. Mantine joined them to the number,
 *   so "10.000,50" became 1.000.050.
 */
export const NumberInput = forwardRef<HTMLInputElement, NumberInputProps>(
  (
    {
      thousandSeparator,
      decimalSeparator = ',',
      decimalScale,
      allowDecimal = true,
      fixedDecimalScale,
      isAllowed,
      value,
      onChange,
      onBlur,
      ...props
    },
    ref
  ) => {
    const [typed, setTyped] = useState<Typed>();
    const isWhole = !allowDecimal || decimalScale === 0;
    // A stored amount with cents can still be edited down to a whole one.
    const hasCents = typeof value === 'number' && !Number.isInteger(value);

    const isTyping =
      typed !== undefined &&
      (typeof value === 'number' || value === '') &&
      Number(amountOf(typed)) === Number(value);

    return (
      <MantineNumberInput
        ref={ref}
        thousandSeparator={thousandSeparator}
        decimalSeparator={decimalSeparator}
        allowedDecimalSeparators={thousandSeparator || isWhole ? [decimalSeparator] : undefined}
        decimalScale={isWhole ? 2 : decimalScale}
        fixedDecimalScale={isWhole ? false : fixedDecimalScale}
        isAllowed={(next) =>
          (!isWhole ||
            hasCents ||
            next.floatValue === undefined ||
            Number.isInteger(next.floatValue)) &&
          (isAllowed?.(next) ?? true)
        }
        value={isTyping ? typed : value}
        onChange={(next) => {
          setTyped(next);
          onChange?.(amountOf(next));
        }}
        onBlur={(event) => {
          setTyped(undefined);
          onBlur?.(event);
        }}
        {...props}
      />
    );
  }
);
