import { Anchor, Badge, Divider, Group, Paper, Stack, Table, Text } from '@mantine/core';
import { IconPackage } from '@tabler/icons-react';
import { Link } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import { formatDate, formatIDR } from '@/module/sales/domain/saleFormat';
import { fromCents, toCents } from '@/module/sales/domain/saleMoney';
import { creditAppliedOf, type SaleReturn } from '@/module/sales/domain/saleReturn';
import { routes } from '@/router/routes';
import { ReturnSection } from './ReturnDetailSections';

const num = { fontVariantNumeric: 'tabular-nums' } as const;

const TotalRow = ({ label, value, strong }: { label: string; value: number; strong?: boolean }) => (
  <Group justify="space-between">
    <Text size="sm" fw={strong ? 700 : 400} c={strong ? undefined : 'dimmed'}>
      {label}
    </Text>
    <Text size="sm" fw={strong ? 700 : 500} style={num}>
      {formatIDR(value)}
    </Text>
  </Group>
);

/** The lines a return takes back and how the total is worked out. */
export function ReturnLinesCard({ ret }: Readonly<{ ret: SaleReturn }>) {
  const { t } = useTranslation('salesReturns');
  return (
    <ReturnSection
      title={t('detail.linesTitle')}
      subtitle={t('detail.linesSubtitle')}
      icon={<IconPackage size={18} />}
      action={
        <Badge color="gray" variant="light">
          {t('detail.itemCount', { count: ret.items.length })}
        </Badge>
      }
    >
      <Table.ScrollContainer minWidth={560}>
        <Table verticalSpacing="xs" horizontalSpacing="sm">
          <Table.Thead bg="gray.0">
            <Table.Tr>
              <Table.Th w={50}>{t('detail.colNo')}</Table.Th>
              <Table.Th>{t('detail.colItem')}</Table.Th>
              <Table.Th ta="right">{t('detail.colQuantity')}</Table.Th>
              <Table.Th ta="right">{t('detail.colNetPrice')}</Table.Th>
              <Table.Th ta="right">{t('detail.colTax')}</Table.Th>
              <Table.Th ta="right">{t('detail.colAmount')}</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {ret.items.map((item, index) => (
              <Table.Tr key={item.id || index}>
                <Table.Td>{index + 1}</Table.Td>
                <Table.Td>
                  <Text size="sm" fw={600}>
                    {item.product?.name || item.description || '–'}
                  </Text>
                  {item.description && item.description !== item.product?.name && (
                    <Text size="xs" c="dimmed">
                      {item.description}
                    </Text>
                  )}
                  {item.taxBreakdown?.map((tax) => (
                    <Text key={tax.tax} size="xs" c={tax.effect === 'deduct' ? 'red' : 'dimmed'}>
                      {tax.name}: {tax.effect === 'deduct' ? '−' : '+'}
                      {formatIDR(tax.amount)}
                    </Text>
                  ))}
                </Table.Td>
                <Table.Td ta="right" style={num}>
                  {item.quantity}
                </Table.Td>
                <Table.Td ta="right" style={num}>
                  {formatIDR(
                    item.quantity > 0 ? (item.amount - item.discountAmount) / item.quantity : 0
                  )}
                </Table.Td>
                <Table.Td ta="right" style={num}>
                  {item.taxAmount ? (
                    formatIDR(item.taxAmount)
                  ) : (
                    <Text span size="sm" c="dimmed">
                      {t('form.noTax')}
                    </Text>
                  )}
                </Table.Td>
                <Table.Td ta="right" style={num}>
                  {formatIDR(fromCents(toCents(item.amount) - toCents(item.discountAmount)))}
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
    </ReturnSection>
  );
}

interface ReturnCreditCardProps {
  ret: SaleReturn;
  /** Whether the user may take a use of credit back. */
  canCancelApplication: boolean;
  onCancelApplication: (applicationId: string) => void;
}

/** What is left of the credit, and every use of it with a way to take an unused one back. */
export function ReturnCreditCard({
  ret,
  canCancelApplication,
  onCancelApplication,
}: Readonly<ReturnCreditCardProps>) {
  const { t } = useTranslation('salesReturns');
  return (
    <Paper withBorder radius="lg" p="lg" bg="white">
      <Text fw={700} mb="sm">
        {t('detail.creditTitle')}
      </Text>
      <Stack gap={6}>
        <TotalRow strong label={t('detail.creditRemaining')} value={ret.creditRemaining} />
        <TotalRow label={t('detail.creditUsed')} value={creditAppliedOf(ret)} />
        {ret.refundHeld > 0 && (
          <TotalRow label={t('detail.refundProcessing')} value={ret.refundHeld} />
        )}
        <TotalRow label={t('detail.refunded')} value={ret.refundAmount} />
      </Stack>
      <Divider my="md" />
      <Text size="sm" fw={600} mb="xs">
        {t('detail.applicationsTitle')}
      </Text>
      {ret.applications.length === 0 ? (
        <Text size="sm" c="dimmed">
          {t('detail.applicationsEmpty')}
        </Text>
      ) : (
        <Stack gap="xs">
          {ret.applications.map((application) => (
            <Group key={application.id} justify="space-between" wrap="nowrap" align="flex-start">
              <Stack gap={0}>
                <Text size="sm" fw={600}>
                  {application.saleNumber || '–'}
                </Text>
                <Text size="xs" c="dimmed">
                  {formatDate(application.appliedAt)}
                </Text>
              </Stack>
              <Stack gap={2} align="flex-end">
                <Text size="sm" style={num}>
                  {formatIDR(application.amount)}
                </Text>
                {application.voided ? (
                  <Badge size="xs" color="gray" variant="light">
                    {t('detail.applicationVoided')}
                  </Badge>
                ) : (
                  canCancelApplication && (
                    <Anchor
                      component="button"
                      type="button"
                      size="xs"
                      c="red.7"
                      onClick={() => onCancelApplication(application.id)}
                    >
                      {t('actions.cancelApplication')}
                    </Anchor>
                  )
                )}
              </Stack>
            </Group>
          ))}
        </Stack>
      )}
      {ret.refundRequests.length > 0 && (
        <>
          <Divider my="md" />
          <Text size="sm" fw={600} mb="xs">
            {t('detail.refundRequestsTitle')}
          </Text>
          <Stack gap="sm">
            {ret.refundRequests.map((request) => (
              <Group
                key={request.id || request.requestId}
                justify="space-between"
                align="flex-start"
              >
                <Stack gap={2}>
                  <Anchor
                    component={Link}
                    to={routes.purchases.paymentRequestDetail.replace(':id', request.requestId)}
                    size="sm"
                    fw={700}
                  >
                    {request.requestNumber}
                  </Anchor>
                  {request.voucherId && (
                    <Anchor
                      component={Link}
                      to={routes.purchases.paymentDetail.replace(':id', request.voucherId)}
                      size="xs"
                    >
                      {request.voucherNumber}
                    </Anchor>
                  )}
                  <Text size="xs" c="dimmed">
                    {t(`detail.refundStatus.${request.status}`, { defaultValue: request.status })}
                  </Text>
                </Stack>
                <Text size="sm" fw={600} style={num}>
                  {formatIDR(request.amount)}
                </Text>
              </Group>
            ))}
          </Stack>
        </>
      )}
    </Paper>
  );
}

export const ReturnMemoCard = ({ ret }: Readonly<{ ret: SaleReturn }>) => {
  const { t } = useTranslation('salesReturns');
  if (!ret.memo) return null;
  return (
    <Paper withBorder radius="lg" p="lg" bg="white">
      <Text fw={700} mb={4}>
        {t('detail.memo')}
      </Text>
      <Text size="sm" style={{ whiteSpace: 'pre-wrap' }}>
        {ret.memo}
      </Text>
    </Paper>
  );
};
