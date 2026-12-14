import { Alert, Badge, Paper, Stack, Table, Text } from '@mantine/core';
import { useTranslation } from '@/i18n';
import type { CashAdvance, CashAdvanceList } from '@/module/cash-advance/domain/cashAdvance';

interface CashAdvanceListPanelProps {
  data?: CashAdvanceList;
  isLoading: boolean;
  error?: unknown;
  language: string;
  describeError: (error: unknown) => string;
  onOpen: (advance: CashAdvance) => void;
}

const money = (value: number, language: string) =>
  new Intl.NumberFormat(language === 'en' ? 'en-US' : 'id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value);

export const CashAdvanceListPanel = ({
  data,
  isLoading,
  error,
  language,
  describeError,
  onOpen,
}: CashAdvanceListPanelProps) => {
  const { t } = useTranslation('cashAdvance');

  return (
    <Paper withBorder radius="lg" p="md">
      <Stack gap="sm">
        <Text fw={600}>{t('list.title')}</Text>
        {error !== undefined && error !== null && <Alert color="red">{describeError(error)}</Alert>}
        <Table striped highlightOnHover withTableBorder>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>{t('list.number')}</Table.Th>
              <Table.Th>{t('list.beneficiary')}</Table.Th>
              <Table.Th>{t('list.amount')}</Table.Th>
              <Table.Th>{t('list.balance')}</Table.Th>
              <Table.Th>{t('list.status')}</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {(data?.results ?? []).map((row) => (
              <Table.Tr key={row.id} onClick={() => onOpen(row)} style={{ cursor: 'pointer' }}>
                <Table.Td>{row.transactionNumber}</Table.Td>
                <Table.Td>{row.beneficiary?.name || '—'}</Table.Td>
                <Table.Td>{money(row.requestedAmount, language)}</Table.Td>
                <Table.Td>{money(row.cashOutstanding, language)}</Table.Td>
                <Table.Td>
                  <Badge color={row.overdue ? 'red' : 'blue'}>
                    {row.overdue ? t('status.OVERDUE') : t(`status.${row.status}`)}
                  </Badge>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
        {!isLoading && (data?.results.length ?? 0) === 0 && (
          <Text c="dimmed">{t('list.empty')}</Text>
        )}
      </Stack>
    </Paper>
  );
};
