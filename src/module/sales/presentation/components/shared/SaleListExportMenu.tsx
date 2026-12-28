import { useState } from 'react';
import { Button, Menu } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
  IconChevronDown,
  IconDownload,
  IconFileSpreadsheet,
  IconFileTypeCsv,
  IconFileTypePdf,
} from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import {
  fetchSaleListExport,
  type SaleListExportKind,
  type SaleListExportParams,
  type SaleListExportFormat,
} from '@/module/sales/infrastructure/saleListExportApi';
import { downloadBlob } from '../../hooks/downloadBlob';

export function SaleListExportMenu({
  kind,
  count,
  params,
}: {
  kind: SaleListExportKind;
  count: number;
  params: SaleListExportParams;
}) {
  const { t } = useTranslation('sales');
  const [busy, setBusy] = useState(false);
  const fileNames: Record<SaleListExportKind, string> = {
    invoices: 'Faktur-Penjualan',
    quotes: 'Penawaran',
    orders: 'Pesanan-Penjualan',
    payments: 'Pembayaran-Masuk',
    returns: 'Retur-Penjualan',
    receivableCustomers: 'Piutang-Usaha-per-Pelanggan',
    receivableInvoices: 'Piutang-Usaha-per-Faktur',
  };
  const download = async (format: SaleListExportFormat) => {
    setBusy(true);
    try {
      const data = await fetchSaleListExport(kind, format, params);
      downloadBlob(data, `${fileNames[kind]}-${new Date().toISOString().slice(0, 10)}.${format}`);
    } catch {
      notifications.show({ color: 'red', message: t('listExport.failed') });
    } finally {
      setBusy(false);
    }
  };
  return (
    <Menu position="bottom-end" width={230} shadow="md" withinPortal>
      <Menu.Target>
        <Button
          variant="default"
          size="sm"
          radius="md"
          style={{ marginLeft: 'auto' }}
          leftSection={<IconDownload size={16} />}
          rightSection={<IconChevronDown size={14} />}
          disabled={count === 0}
          loading={busy}
        >
          {t('listExport.action')}
        </Button>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Label>
          {t(
            kind === 'receivableCustomers'
              ? 'listExport.customerCount'
              : kind === 'receivableInvoices'
                ? 'listExport.invoiceCount'
                : 'listExport.count',
            { count }
          )}
        </Menu.Label>
        <Menu.Item leftSection={<IconFileTypePdf size={16} />} onClick={() => download('pdf')}>
          {t('listExport.pdf')}
        </Menu.Item>
        <Menu.Item leftSection={<IconFileSpreadsheet size={16} />} onClick={() => download('xlsx')}>
          {t('listExport.xlsx')}
        </Menu.Item>
        <Menu.Item leftSection={<IconFileTypeCsv size={16} />} onClick={() => download('csv')}>
          {t('listExport.csv')}
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}
