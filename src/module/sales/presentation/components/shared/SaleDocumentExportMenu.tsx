import { useState } from 'react';
import { ActionIcon, Button, Menu } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
  IconChevronDown,
  IconDotsVertical,
  IconDownload,
  IconFileSpreadsheet,
  IconFileTypeCsv,
  IconFileTypePdf,
} from '@tabler/icons-react';
import apiClient from '@/lib/http/apiClient';
import { useTranslation } from '@/i18n';
import { downloadBlob } from '../../hooks/downloadBlob';

type DocumentKind = 'invoice' | 'quote' | 'order' | 'return' | 'payment';
const base: Record<DocumentKind, string> = {
  invoice: '/v1/sales',
  quote: '/v1/sale-quotes',
  order: '/v1/sale-orders',
  return: '/v1/sale-returns',
  payment: '/v1/sale-payments',
};

export function SaleDocumentExportMenu({
  kind,
  id,
  number,
  onPdf,
  compact = false,
}: {
  kind: DocumentKind;
  id: string;
  number: string;
  onPdf?: () => void;
  compact?: boolean;
}) {
  const { t } = useTranslation('sales');
  const [busy, setBusy] = useState(false);
  const exportFile = async (format: 'pdf' | 'xlsx' | 'csv') => {
    setBusy(true);
    try {
      const path =
        format === 'pdf' && kind === 'payment'
          ? `${base[kind]}/${id}/receipt`
          : `${base[kind]}/${id}/export/${format}`;
      const { data } = await apiClient.get<Blob>(path, {
        responseType: 'blob',
      });
      downloadBlob(data, `${number.replace(/[^a-zA-Z0-9_.-]+/g, '-')}.${format}`);
    } catch {
      notifications.show({ color: 'red', message: t('documentExport.failed') });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Menu position="bottom-end" shadow="md" width={220} withinPortal>
      <Menu.Target>
        {compact ? (
          <ActionIcon
            variant="default"
            size="sm"
            aria-label={`${t('documentExport.payment')} ${number}`}
            loading={busy}
            onClick={(event) => event.stopPropagation()}
          >
            <IconDotsVertical size={16} />
          </ActionIcon>
        ) : (
          <Button
            variant="default"
            size="sm"
            radius="md"
            leftSection={<IconDownload size={16} />}
            rightSection={<IconChevronDown size={14} />}
            loading={busy}
          >
            {t('documentExport.action')}
          </Button>
        )}
      </Menu.Target>
      <Menu.Dropdown onClick={(event) => event.stopPropagation()}>
        <Menu.Label>{t('documentExport.choose')}</Menu.Label>
        {(onPdf || kind === 'payment') && (
          <Menu.Item
            leftSection={<IconFileTypePdf size={16} />}
            onClick={onPdf ?? (() => exportFile('pdf'))}
          >
            {t('documentExport.pdf')}
          </Menu.Item>
        )}
        <Menu.Item
          leftSection={<IconFileSpreadsheet size={16} />}
          onClick={() => exportFile('xlsx')}
        >
          {t('documentExport.xlsx')}
        </Menu.Item>
        <Menu.Item leftSection={<IconFileTypeCsv size={16} />} onClick={() => exportFile('csv')}>
          {t('documentExport.csv')}
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}
