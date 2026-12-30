import { useState } from 'react';
import { Alert, Group, SegmentedControl, Stack, Text } from '@mantine/core';
import { IconAlertCircle } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { MasterImportPreview } from '@/lib/http/masterImport';
import { ImportPagination } from '@/components/ui/MasterImport/ImportPagination';
import { useImportPaging } from '@/components/ui/MasterImport/useImportPaging';
import {
  MasterImportPreviewTable,
  type MasterImportSummaryColumn,
} from './MasterImportPreviewTable';

interface MasterImportRowsPreviewProps {
  preview: MasterImportPreview;
  summaryColumns?: MasterImportSummaryColumn[];
  scrollWidth?: number;
  warningLabel?: (account: string) => string;
  invoiceCountLabel?: (count: number) => string;
}

/**
 * What the chosen file holds; it opens on the rows to fix when there are any. Mount it with a new
 * `key` per preview so it starts over.
 */
export function MasterImportRowsPreview({
  preview,
  summaryColumns,
  scrollWidth,
  warningLabel,
  invoiceCountLabel,
}: Readonly<MasterImportRowsPreviewProps>) {
  const { t, currentLanguage } = useTranslation('common');
  const [filter, setFilter] = useState<'invalid' | 'all'>(preview.invalidRows ? 'invalid' : 'all');

  const rows =
    filter === 'invalid' ? preview.rows.filter((row) => row.errors.length > 0) : preview.rows;
  const { visible, setPage, paging } = useImportPaging(rows);
  const ready = preview.canImport && preview.invalidRows === 0 && !!preview.previewToken;
  const summary = () => {
    if (ready) return t('masterImport.allReady', { count: preview.validRows });
    if (preview.invalidRows) {
      return t('masterImport.rowsToFix', {
        invalid: preview.invalidRows,
        total: preview.totalRows,
      });
    }
    return t('masterImport.previewNotImportable');
  };

  return (
    <Stack gap="md">
      <Group justify="space-between" align="center" wrap="wrap" gap="md">
        <Stack gap={2}>
          <Text size="sm" fw={600} c={ready ? 'green.8' : 'red.7'}>
            {summary()}
          </Text>
          {preview.totalInvoices !== undefined && invoiceCountLabel && (
            <Text size="xs" c="dimmed">
              {invoiceCountLabel(preview.totalInvoices)}
            </Text>
          )}
        </Stack>
        {preview.invalidRows > 0 && (
          <SegmentedControl
            size="sm"
            radius="md"
            value={filter}
            onChange={(value) => {
              setFilter(value as 'invalid' | 'all');
              setPage(1);
            }}
            data={[
              {
                label: t('masterImport.filterInvalid', { count: preview.invalidRows }),
                value: 'invalid',
              },
              { label: t('masterImport.filterAll', { count: preview.totalRows }), value: 'all' },
            ]}
          />
        )}
      </Group>
      {preview.warnings?.map((warning) => (
        <Alert key={warning.account} color="yellow" icon={<IconAlertCircle size={16} />}>
          {warningLabel
            ? warningLabel(warning.account)
            : currentLanguage === 'id'
              ? warning.message
              : `Old invoice balance for account ${warning.account} differs from beginning balance.`}
        </Alert>
      ))}
      <MasterImportPreviewTable
        columns={preview.columns}
        summaryColumns={summaryColumns}
        scrollWidth={scrollWidth}
        rows={visible}
        rowLabel={t('masterImport.colRow')}
        errorTitle={t('masterImport.resultColumn')}
        readyLabel={t('masterImport.rowReady')}
        noRowsLabel={t('masterImport.noRows')}
      />
      <ImportPagination {...paging} />
    </Stack>
  );
}
