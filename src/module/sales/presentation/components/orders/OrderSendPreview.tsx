import { useEffect, useState } from 'react';
import { Alert, Button, Group, Loader, Paper, Stack, Text } from '@mantine/core';
import { IconDownload } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { SaleOrder } from '@/module/sales/domain/saleOrder';
import { orderAttachmentFilename } from '@/module/sales/domain/saleDocFormat';
import { downloadBlob } from '../../hooks/downloadBlob';
import { useOrderPdfPreview } from '../../hooks/useOrderQueries';

export function OrderSendPreview({ order }: Readonly<{ order: SaleOrder }>) {
  const { t } = useTranslation('salesOrders');
  const pdfQuery = useOrderPdfPreview(order.id);
  const filename = orderAttachmentFilename(order.transactionNumber);
  const [preview, setPreview] = useState<{ blob: Blob; url: string } | null>(null);

  useEffect(() => {
    if (!pdfQuery.data) return undefined;

    const url = URL.createObjectURL(pdfQuery.data);
    setPreview({ blob: pdfQuery.data, url });
    return () => URL.revokeObjectURL(url);
  }, [pdfQuery.data]);

  const previewUrl = preview && preview.blob === pdfQuery.data ? preview.url : null;

  return (
    <Stack gap="xs" miw={0}>
      <Group justify="space-between" align="center">
        <Text size="sm" fw={600}>
          {t('send.attachment')}
        </Text>
        <Button
          size="sm"
          variant="subtle"
          leftSection={<IconDownload size={16} />}
          loading={pdfQuery.isPending}
          disabled={!pdfQuery.data}
          onClick={() => pdfQuery.data && downloadBlob(pdfQuery.data, filename)}
        >
          {t('send.download')}
        </Button>
      </Group>
      <Text size="sm" c="dimmed" truncate>
        {filename}
      </Text>
      <Paper
        withBorder
        radius="sm"
        bg="gray.0"
        h={{ base: 300, sm: 420 }}
        p={0}
        role="region"
        aria-label={t('send.previewTitle', { number: order.transactionNumber })}
      >
        {previewUrl ? (
          <iframe
            src={`${previewUrl}#toolbar=0&navpanes=0&view=FitH`}
            title={t('send.previewTitle', { number: order.transactionNumber })}
            style={{ border: 0, display: 'block', width: '100%', height: '100%' }}
          />
        ) : (
          <Stack align="center" justify="center" h="100%" role="status">
            {pdfQuery.isPending && (
              <>
                <Loader size="sm" />
                <Text size="xs" c="dimmed">
                  {t('send.previewLoading')}
                </Text>
              </>
            )}
          </Stack>
        )}
      </Paper>
      <Text size="xs" c="dimmed">
        {t('send.previewHint')}
      </Text>
      {pdfQuery.isError && (
        <Alert color="orange" title={t('send.previewFailed')}>
          <Group justify="space-between" align="center" gap="xs">
            <Text size="xs">{t('send.previewFailedHint')}</Text>
            <Button size="compact-xs" variant="light" onClick={() => pdfQuery.refetch()}>
              {t('send.previewRetry')}
            </Button>
          </Group>
        </Alert>
      )}
    </Stack>
  );
}
