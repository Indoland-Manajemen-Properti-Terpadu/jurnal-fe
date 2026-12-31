import { useEffect, useState } from 'react';
import { TextInput } from '@mantine/core';
import { useDebouncedCallback } from '@mantine/hooks';

const TYPING_PAUSE_MS = 600;

const isUnfinished = ({ value, validity }: HTMLInputElement) =>
  validity.badInput || (value !== '' && value < '1900');

interface PeriodDateInputProps {
  label: string;
  value: string | null;
  error: boolean;
  onChange: (value: string | null) => void;
}

/**
 * One end of the period. The browser reports a date after every digit, so the filter waits for a pause and skips
 * what is still being typed: a half filled field, or the year 0202 on the way to 2026.
 */
export function PeriodDateInput({ label, value, error, onChange }: Readonly<PeriodDateInputProps>) {
  const [draft, setDraft] = useState(value ?? '');
  const apply = useDebouncedCallback(onChange, TYPING_PAUSE_MS);
  useEffect(() => {
    // the period changed elsewhere, so a date still waiting to apply is out of date
    apply.cancel();
    setDraft(value ?? '');
  }, [value, apply]);

  return (
    <TextInput
      type="date"
      aria-label={label}
      value={draft}
      error={error}
      onChange={(event) => {
        const next = event.currentTarget.value;
        setDraft(next);
        if (isUnfinished(event.currentTarget)) apply.cancel();
        else apply(next || null);
      }}
      // Leaving a half typed date shows the one the list still uses. A date emptied part by part is applied here,
      // because React reports no change between half empty and empty.
      onBlur={(event) => {
        const next = event.currentTarget.value;
        if (isUnfinished(event.currentTarget)) setDraft(value ?? '');
        else if (next !== (value ?? '')) {
          apply(next || null);
          apply.flush();
        }
      }}
      w={160}
    />
  );
}
