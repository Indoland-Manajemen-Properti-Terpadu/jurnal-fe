import { forwardRef, useState } from 'react';
import { NumberInput as MantineNumberInput, type NumberInputProps } from '@mantine/core';

/**
 * Mantine's NumberInput for money and quantities. Three differences:
 * - With a `thousandSeparator`, only `decimalSeparator` starts the decimals. Mantine also takes the
 *   thousands character for one, which turned a typed "10.000" into 10.
 * - `onChange` gives a number while decimals are being typed. Mantine gives the text "2." after
 *   "2,", which fields that keep only numbers dropped, so "2,5" ended up as 5.
 * - A cleared field stays empty while the form keeps 0 for it. Mantine put the "0" back behind the
 *   caret, so a "10.000" typed next became 100.000.
 */
export const NumberInput = forwardRef<HTMLInputElement, NumberInputProps>(
  ({ thousandSeparator, decimalSeparator = '.', value, onChange, onBlur, ...props }, ref) => {
    const [typed, setTyped] = useState<number | string>();

    const change = (next: number | string) => {
      setTyped(next);
      const parsed = Number(next);
      // "-0" stays text: it is the start of "-0,5" and the number would lose its sign.
      const isAmount = next !== '' && Number.isFinite(parsed) && !Object.is(parsed, -0);
      onChange?.(isAmount ? parsed : next);
    };

    // While typing, keep the text ("1,0" for 1, empty for 0) so the next digit lands where it should.
    const isTyping = typeof value === 'number' && typed !== undefined && Number(typed) === value;

    return (
      <MantineNumberInput
        ref={ref}
        thousandSeparator={thousandSeparator}
        decimalSeparator={decimalSeparator}
        allowedDecimalSeparators={thousandSeparator ? [decimalSeparator] : undefined}
        value={isTyping ? typed : value}
        onChange={change}
        onBlur={(event) => {
          setTyped(undefined);
          onBlur?.(event);
        }}
        {...props}
      />
    );
  }
);
