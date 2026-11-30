import { Alert, Anchor, Button, Group, Stack, Text } from '@mantine/core';
import { IconAlertTriangle, IconRefresh } from '@tabler/icons-react';
import { Link } from 'react-router-dom';
import type { BillPriceChangeGate } from '@/module/purchases/domain/billPriceChangeGate';
import type { PriceChangeRequest } from '@/module/purchases/domain/purchasePriceChanges';
import { useTranslation } from '@/i18n';
import { routes } from '@/router/routes';

interface BillPriceChangeStateProps {
  sourceIsManual: boolean;
  gate: BillPriceChangeGate;
  orderId?: string;
  orderNumber: string;
  previewReady: boolean;
  previewLoading: boolean;
  previewError: boolean;
  previewErrorMessage?: string;
  refreshLoading: boolean;
  pendingRequest?: PriceChangeRequest | null;
  onRefresh: () => void;
}

export const BillPriceChangeState = ({
  sourceIsManual,
  gate,
  orderId,
  orderNumber,
  previewReady,
  previewLoading,
  previewError,
  previewErrorMessage,
  refreshLoading,
  pendingRequest,
  onRefresh,
}: Readonly<BillPriceChangeStateProps>) => {
  const { t } = useTranslation('purchases');
  if (sourceIsManual) return null;

  const refresh = (
    <Button
      variant="light"
      size="xs"
      leftSection={<IconRefresh size={14} />}
      loading={refreshLoading}
      onClick={onRefresh}
    >
      {t('bills.priceChange.refresh')}
    </Button>
  );

  if (gate.priceChangePending) {
    const stageIndex = pendingRequest?.approvalStage ?? 0;
    const approver =
      pendingRequest?.pending[0]?.name ??
      pendingRequest?.plan[stageIndex]?.name ??
      t('bills.priceChange.pendingGeneric');
    const number = pendingRequest?.purchaseOrderNumber || orderNumber;
    return (
      <Alert
        color="yellow"
        variant="light"
        icon={<IconAlertTriangle size={18} />}
        title={t('bills.priceChange.pendingTitle')}
      >
        <Stack gap="xs">
          <Text size="sm">
            {t('bills.priceChange.pendingBody', { orderNumber: number, approver })}
          </Text>
          <Group justify="space-between" wrap="wrap">
            {orderId && (
              <Anchor component={Link} to={routes.purchases.orderDetail.replace(':id', orderId)}>
                {number || t('bills.priceChange.orderLink')}
              </Anchor>
            )}
            {refresh}
          </Group>
        </Stack>
      </Alert>
    );
  }

  if (previewError) {
    return (
      <Alert color="red" variant="light" title={t('bills.priceChange.previewError')}>
        <Stack gap="xs">
          {previewErrorMessage && <Text size="sm">{previewErrorMessage}</Text>}
          {refresh}
        </Stack>
      </Alert>
    );
  }

  if (previewLoading) {
    return (
      <Alert color="gray" variant="light" title={t('bills.priceChange.previewLoading')}>
        {refresh}
      </Alert>
    );
  }

  if (!previewReady) return null;

  if (gate.splitOrders) {
    return (
      <Alert color="yellow" variant="light" title={t('bills.priceChange.splitTitle')}>
        {t('bills.priceChange.splitBody')}
      </Alert>
    );
  }

  return null;
};
