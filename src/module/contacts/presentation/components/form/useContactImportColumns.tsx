import { Text } from '@mantine/core';
import type { MasterImportSummaryColumn } from '@/components/ui/MasterImport/MasterImportPreviewTable';
import { useTranslation } from '@/i18n';

type Values = Record<string, unknown>;

const text = (value: unknown) =>
  typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '';

function Cell({ main, sub, strong }: Readonly<{ main: string; sub?: string; strong?: boolean }>) {
  return (
    <>
      <Text size="sm" fw={strong ? 700 : 400} style={{ overflowWrap: 'anywhere' }}>
        {main || '—'}
      </Text>
      {sub && (
        <Text size="xs" c="dimmed">
          {sub}
        </Text>
      )}
    </>
  );
}

/** The few fields that identify a contact; the rest of the file is checked but not listed. */
export function useContactImportColumns(): MasterImportSummaryColumn[] {
  const { t } = useTranslation('contacts');

  const term = (value: unknown) => {
    const days = text(value);
    return /^\d+$/.test(days) ? t('import.termDays', { count: Number(days) }) : days;
  };

  return [
    {
      key: 'contact',
      title: t('import.columns.contact'),
      render: (values: Values) => (
        <Cell main={text(values.displayName)} sub={text(values.contactType)} strong />
      ),
    },
    {
      key: 'company',
      title: t('import.columns.company'),
      render: (values: Values) => (
        <Cell
          main={text(values.companyName)}
          sub={[values.prefix, values.firstName, values.middleName, values.lastName]
            .map(text)
            .filter(Boolean)
            .join(' ')}
        />
      ),
    },
    {
      key: 'reach',
      title: t('import.columns.reach'),
      render: (values: Values) => (
        <Cell main={text(values.email)} sub={text(values.mobile) || text(values.telephone)} />
      ),
    },
    {
      key: 'city',
      title: t('import.columns.city'),
      render: (values: Values) => <Cell main={text(values.billingCity)} />,
    },
    {
      key: 'term',
      title: t('import.columns.term'),
      render: (values: Values) => <Cell main={term(values.termDays)} />,
    },
  ];
}
