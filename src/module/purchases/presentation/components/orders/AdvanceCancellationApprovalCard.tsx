import { Badge, Stack, Text } from '@mantine/core';
import { IconShieldCheck } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { AdvanceCancellationApproval } from '@/module/purchases/domain/purchaseDocuments';
import { ApprovalPanel } from '@/module/purchases/presentation/components/shared/ApprovalPanel';
import { SectionCard } from '@/module/purchases/presentation/components/shared/SectionCard';
import { formatDay } from '@/module/purchases/presentation/components/shared/format';

interface AdvanceCancellationApprovalCardProps {
  cancellation: AdvanceCancellationApproval | null;
  busy?: boolean;
  onApprove: (note?: string) => void;
  onReject: (reason: string) => void;
}

/** Shows a DP cancellation request and the approval steps until the last approver decides it. */
export const AdvanceCancellationApprovalCard = ({
  cancellation,
  busy,
  onApprove,
  onReject,
}: Readonly<AdvanceCancellationApprovalCardProps>) => {
  const { t, currentLanguage } = useTranslation('purchases');
  if (!cancellation || cancellation.status !== 'PENDING_APPROVAL') return null;

  const statusLabel =
    cancellation.status === 'PENDING_APPROVAL'
      ? t('orders.detail.dp.cancelApprovalPending')
      : cancellation.status === 'APPROVED'
        ? t('orders.detail.dp.cancelApprovalApproved')
        : cancellation.status === 'REJECTED'
          ? t('orders.detail.dp.cancelApprovalRejected')
          : cancellation.status;

  return (
    <SectionCard
      icon={IconShieldCheck}
      title={t('orders.detail.dp.cancelApprovalTitle')}
      subtitle={t('orders.detail.dp.cancelApprovalSubtitle')}
      action={
        <Badge
          color={
            cancellation.status === 'PENDING_APPROVAL'
              ? 'orange'
              : cancellation.status === 'APPROVED'
                ? 'green'
                : 'gray'
          }
          variant="light"
        >
          {statusLabel}
        </Badge>
      }
    >
      <Stack gap="sm">
        <Text size="sm">{cancellation.reason}</Text>
        {(cancellation.requestedBy || cancellation.requestedAt) && (
          <Text size="xs" c="dimmed">
            {[
              cancellation.requestedBy,
              cancellation.requestedAt
                ? formatDay(cancellation.requestedAt.slice(0, 10), currentLanguage)
                : '',
            ]
              .filter(Boolean)
              .join(' · ')}
          </Text>
        )}
        <ApprovalPanel
          approval={cancellation.approval}
          status={cancellation.status}
          canApprove={cancellation.approval.canDecide}
          busy={busy}
          rejectMinLength={1}
          rejectMaxLength={500}
          onApprove={onApprove}
          onReject={onReject}
          bare
        />
      </Stack>
    </SectionCard>
  );
};
