import { useState, type ReactNode } from 'react';
import { Alert, Anchor, Button, Divider, Group, Paper, Progress, Stack, Text } from '@mantine/core';
import { IconClockHour4, IconCoins, IconX } from '@tabler/icons-react';
import { Link } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import {
  canCancelAdvanceRequest,
  hasActiveAdvanceBill,
} from '@/module/purchases/domain/orderAdvance';
import {
  advancePaidPercent,
  orderAdvanceBreakdown,
  type AdvanceLineAmounts,
} from '@/module/purchases/domain/orderAdvanceBreakdown';
import { fromMinor } from '@/lib/money/money';
import type { AdvanceDocRef, OrderAdvanceState } from '@/module/purchases/domain/purchaseDocuments';
import type { PurchaseStatus } from '@/module/purchases/domain/purchaseStatus';
import { formatAmount } from '@/module/purchases/presentation/components/shared/format';
import { SectionCard } from '@/module/purchases/presentation/components/shared/SectionCard';
import { StatusBadge } from '@/module/purchases/presentation/components/shared/StatusBadge';
import { ReasonModal } from '@/module/purchases/presentation/components/shared/ReasonModal';
import { routes } from '@/router/routes';
import classes from './OrderAdvanceCard.module.css';

interface DocRowProps {
  label: string;
  doc: AdvanceDocRef | undefined;
  route: string;
  action?: ReactNode;
}

/** One document of the advance: its number as a link with its status, or a plain "Belum ada". */
const DocRow = ({ label, doc, route, action }: Readonly<DocRowProps>) => {
  const { t } = useTranslation('purchases');
  return (
    <Group justify="space-between" wrap="wrap" className={classes.documentRow}>
      <Text size="sm" c="dimmed" className={classes.documentLabel}>
        {label}
      </Text>
      {doc ? (
        <Group gap="sm" wrap="wrap" className={classes.documentValue}>
          <Anchor component={Link} to={route.replace(':id', doc.id)} size="sm" fw={700}>
            {doc.number}
          </Anchor>
          <StatusBadge status={doc.status as PurchaseStatus} />
        </Group>
      ) : (
        <Text size="sm" c="dimmed">
          {t('orders.detail.dp.none')}
        </Text>
      )}
      {action}
    </Group>
  );
};

interface OrderAdvanceCardProps {
  advance: OrderAdvanceState;
  advanceLines?: AdvanceLineAmounts[];
  orderId?: string;
  canCancelAdvancePermission?: boolean;
  isCancelPending?: boolean;
  onCancelAdvance?: (requestId: string, reason: string) => Promise<unknown>;
}

/** The advance (DP) of an order: its amount, status and linked documents. */
export const OrderAdvanceCard = ({
  advance,
  advanceLines = [],
  orderId,
  canCancelAdvancePermission = false,
  isCancelPending = false,
  onCancelAdvance,
}: Readonly<OrderAdvanceCardProps>) => {
  const { t } = useTranslation('purchases');
  const [cancelingRequest, setCancelingRequest] = useState<AdvanceDocRef | null>(null);
  const paidPercent = advancePaidPercent(advance.paidAmount, advance.amount);
  const breakdown = orderAdvanceBreakdown(advanceLines);
  const formatMinor = (minor: number) => formatAmount(Number(fromMinor(minor)));
  const waiting = !advance.receiptAllowed;
  // Request-only advances may have several DP requests; the other flows show their latest reference.
  const last = (docs: AdvanceDocRef[]) => docs[docs.length - 1];
  const requestDocs =
    advance.mode === 'REQUEST'
      ? advance.paymentRequests
      : [last(advance.paymentRequests)].filter((doc): doc is AdvanceDocRef => Boolean(doc));
  const activeAdvanceBills = advance.bills.filter((bill) => bill.status !== 'VOID');

  return (
    <SectionCard
      icon={IconCoins}
      flush
      title={t('orders.detail.dp.title')}
      subtitle={t('orders.detail.dp.subtitle')}
    >
      <Stack gap="md" px="lg" py="lg">
        <Paper className={classes.summary} radius="md">
          <div className={classes.summaryTop}>
            <div>
              <Text size="sm" c="dimmed">
                {t(
                  advance.mode === 'BILL'
                    ? 'orders.detail.dp.payable'
                    : 'orders.detail.dp.requested'
                )}
              </Text>
              <Text className={classes.amount}>{formatAmount(advance.amount)}</Text>
            </div>
            <div className={classes.nextStep}>
              <Text size="xs" c="dimmed">
                {t(advance.paid ? 'orders.detail.dp.statusLabel' : 'orders.detail.dp.nextStep')}
              </Text>
              <Text size="sm" fw={600} c={advance.paid ? 'green.8' : 'primary.7'}>
                {advance.mode === 'REQUEST' && last(advance.paymentRequests)?.status === 'DRAFT'
                  ? t('orders.detail.dp.requestDraft')
                  : advance.stepLabel}
              </Text>
            </div>
          </div>
          {advance.mode === 'BILL' && advanceLines.length > 0 && (
            <>
              <Divider my="md" />
              <Stack gap={0}>
                {(
                  [
                    ['price', breakdown.price],
                    ['discount', breakdown.discount],
                    ['net', breakdown.net],
                    ['tax', breakdown.tax],
                  ] as const
                ).map(([key, value]) => (
                  <Group
                    key={key}
                    justify="space-between"
                    gap="md"
                    className={key === 'net' ? classes.breakdownNet : classes.breakdownRow}
                  >
                    <Text
                      size="sm"
                      c={key === 'net' ? undefined : 'dimmed'}
                      fw={key === 'net' ? 600 : 400}
                    >
                      {t(`orders.detail.dp.breakdown.${key}`)}
                    </Text>
                    <Text size="sm" fw={key === 'net' ? 600 : 400} className={classes.numeric}>
                      {formatMinor(value)}
                    </Text>
                  </Group>
                ))}
              </Stack>
            </>
          )}
        </Paper>

        <Paper className={classes.payment} radius="md">
          <Group justify="space-between" align="center" gap="sm">
            <Text size="sm" fw={600}>
              {t('orders.detail.dp.paidPercent', { percent: Math.floor(paidPercent) })}
            </Text>
            <Text size="sm" fw={600} className={classes.numeric}>
              {formatAmount(advance.paidAmount)} / {formatAmount(advance.amount)}
            </Text>
          </Group>
          <Progress
            value={paidPercent}
            size="md"
            radius="xl"
            color={paidPercent === 100 ? 'green' : 'primary'}
            aria-label={t('orders.detail.dp.paidPercent', { percent: Math.floor(paidPercent) })}
          />
          {advance.postedAmount > 0 && (
            <Text size="sm" c="dimmed" className={classes.heldAmount}>
              {t('orders.detail.dp.left', {
                held: formatAmount(advance.heldAmount),
                total: formatAmount(advance.postedAmount),
              })}
            </Text>
          )}
        </Paper>
      </Stack>
      <div className={classes.documents}>
        <Text size="xs" fw={600} c="dimmed" tt="uppercase" className={classes.documentsTitle}>
          {t('orders.detail.dp.documentsTitle')}
        </Text>
        {advance.mode === 'BILL' && (
          <DocRow
            label={t('orders.detail.dp.bill')}
            doc={last(advance.bills)}
            route={routes.purchases.billDetail}
          />
        )}
        {requestDocs.length > 0 ? (
          requestDocs.map((request) => {
            const requestCanBeCancelled = canCancelAdvanceRequest(advance, request);
            const canCancel =
              canCancelAdvancePermission &&
              Boolean(orderId) &&
              Boolean(onCancelAdvance) &&
              requestCanBeCancelled;
            return (
              <DocRow
                key={request.id}
                label={t('orders.detail.dp.request')}
                doc={request}
                route={routes.purchases.paymentRequestDetail}
                action={
                  canCancel ? (
                    <Button
                      size="xs"
                      variant="light"
                      color="red"
                      leftSection={<IconX size={14} />}
                      onClick={() => setCancelingRequest(request)}
                    >
                      {t('orders.detail.dp.cancel')}
                    </Button>
                  ) : requestCanBeCancelled && !canCancelAdvancePermission ? (
                    <Text size="xs" c="dimmed">
                      {t('orders.detail.dp.cancelPermissionMissing')}
                    </Text>
                  ) : undefined
                }
              />
            );
          })
        ) : (
          <DocRow
            label={t('orders.detail.dp.request')}
            doc={undefined}
            route={routes.purchases.paymentRequestDetail}
          />
        )}
        <DocRow
          label={t('orders.detail.dp.voucher')}
          doc={last(advance.paymentVouchers)}
          route={routes.purchases.paymentDetail}
        />
      </div>
      {advance.mode === 'BILL' && hasActiveAdvanceBill(advance) && (
        <Alert
          m="lg"
          mt={0}
          color="yellow"
          variant="light"
          radius="md"
          icon={<IconClockHour4 size={18} />}
        >
          <Stack gap="xs">
            <Text size="sm">{t('orders.detail.dp.activeBillWarning')}</Text>
            {activeAdvanceBills.map((bill) => (
              <Anchor
                key={bill.id}
                component={Link}
                to={routes.purchases.billDetail.replace(':id', bill.id)}
                size="sm"
                fw={600}
              >
                {t('orders.detail.dp.activeBillLink', { number: bill.number })}
              </Anchor>
            ))}
          </Stack>
        </Alert>
      )}
      {waiting && advance.receiptBlockReason && (
        <Alert
          m="lg"
          mt={0}
          color="yellow"
          variant="light"
          radius="md"
          icon={<IconClockHour4 size={18} />}
        >
          <Stack gap={4}>
            <Text size="sm" fw={600}>
              {t('orders.detail.dp.receiptUnavailable')}
            </Text>
            <Text size="sm">{advance.receiptBlockReason}</Text>
          </Stack>
        </Alert>
      )}
      <ReasonModal
        opened={Boolean(cancelingRequest)}
        title={t('orders.detail.dp.cancelTitle')}
        description={t('orders.detail.dp.cancelDescription')}
        confirmLabel={t('orders.detail.dp.cancel')}
        label={t('orders.detail.dp.cancelReasonLabel')}
        placeholder={t('orders.detail.dp.cancelReasonPlaceholder')}
        minLength={1}
        maxLength={500}
        loading={isCancelPending}
        onClose={() => setCancelingRequest(null)}
        onConfirm={(reason) => {
          if (!cancelingRequest || !onCancelAdvance) return;
          onCancelAdvance(cancelingRequest.id, reason)
            .then(() => setCancelingRequest(null))
            .catch(() => undefined);
        }}
      />
    </SectionCard>
  );
};
